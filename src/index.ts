import { PANEL_HTML } from "./panel/ui";
import { loadConfig, saveConfig, KvEnv } from "./storage/kvConfig";
import { generateAllLinks } from "./generator/links";
import { generateQrSvg } from "./generator/qr";
import { DEFAULT_CONFIG, ProxyConfig, isUnset, normalizeConfig } from "./config/defaults";
import { handleVlessWebSocket } from "./protocols/vless";
import { handleTrojanWebSocket } from "./protocols/trojan";
import { handleShadowsocksWebSocket } from "./protocols/shadowsocks";

// PANEL_TOKEN را به‌صورت Secret در داشبورد Worker تعریف کنید
export interface Env extends KvEnv {
  PANEL_TOKEN?: string;
}

type WsHandler = (request: Request, ws: WebSocket, config: ProxyConfig) => Promise<void>;

// کش کوتاه‌مدت تا هر اتصال WebSocket یک خواندن KV مصرف نکند
const CONFIG_TTL_MS = 30_000;
let cache: { cfg: ProxyConfig; at: number } | null = null;

async function getConfig(env: Env): Promise<ProxyConfig> {
  if (cache && Date.now() - cache.at < CONFIG_TTL_MS) return cache.cfg;
  const cfg = normalizeConfig(await loadConfig(env));
  cache = { cfg, at: Date.now() };
  return cfg;
}

function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  const n = Math.max(ea.length, eb.length);
  for (let i = 0; i < n; i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

const panelSecret = (env: Env, cfg: ProxyConfig) =>
  (env.PANEL_TOKEN || cfg.panelToken || "").trim();

// توکن پیش‌فرض/خالی هرگز پذیرفته نمی‌شود
function isAuthorized(request: Request, secret: string): boolean {
  if (isUnset(secret)) return false;
  return safeEqual(request.headers.get("x-panel-token") ?? "", secret);
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function unauthorized(secret: string): Response {
  return json(
    {
      error: isUnset(secret)
        ? "توکن پنل تنظیم نشده است. یک Secret با نام PANEL_TOKEN در تنظیمات Worker بسازید."
        : "توکن پنل نامعتبر است.",
    },
    401
  );
}

// تنظیمات بدون توکن پنل برای ارسال به مرورگر
const redact = (cfg: ProxyConfig): ProxyConfig => ({ ...cfg, panelToken: "" });

function pickKnownKeys(body: any, base: ProxyConfig): Partial<ProxyConfig> {
  const out: Record<string, unknown> = { ...base };
  if (body && typeof body === "object") {
    for (const k of Object.keys(DEFAULT_CONFIG)) {
      if (k !== "panelToken" && k in body) out[k] = body[k];
    }
  }
  return out as Partial<ProxyConfig>;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const config = await getConfig(env);

    // 1) WebSocket برای VLESS / Trojan / Shadowsocks
    if ((request.headers.get("Upgrade") || "").toLowerCase() === "websocket") {
      if (config.wsPath !== "/" && !url.pathname.startsWith(config.wsPath)) {
        return new Response("Not found", { status: 404 });
      }

      const hint = (url.searchParams.get("proto") || "vless").toLowerCase();
      let handler: WsHandler | null = null;
      if (hint === "trojan" && config.enableTrojan && !isUnset(config.trojanPassword)) {
        handler = handleTrojanWebSocket;
      } else if (hint === "ss" && config.enableShadowsocks && !isUnset(config.ssPassword)) {
        handler = handleShadowsocksWebSocket;
      } else if (hint === "vless" && config.enableVless && !isUnset(config.uuid)) {
        handler = handleVlessWebSocket;
      }
      if (!handler) return new Response("Not found", { status: 404 });

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      try {
        await handler(request, server, config);
      } catch {
        try { server.close(1011, "error"); } catch {}
        return new Response("Error", { status: 500 });
      }

      const init: ResponseInit & { webSocket: WebSocket } = { status: 101, webSocket: client };
      // برای Early Data باید مقدار Sec-WebSocket-Protocol عیناً برگردد
      const sp = request.headers.get("sec-websocket-protocol");
      if (sp) init.headers = { "Sec-WebSocket-Protocol": sp.split(",")[0].trim() };
      return new Response(null, init);
    }

    const panelPath = env.PANEL_PATH || "/panel";
    const subPath = env.SUB_PATH || "/sub";
    const secret = panelSecret(env, config);
    const subUrlOf = (cfg: ProxyConfig) =>
      `${url.origin}${subPath}?token=${encodeURIComponent(cfg.subToken)}`;

    // 2) پنل (خود HTML شامل هیچ اطلاعات محرمانه‌ای نیست)
    if (url.pathname === panelPath && request.method === "GET") {
      return new Response(PANEL_HTML, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "no-referrer",
        },
      });
    }

    // 3) خواندن/ذخیره تنظیمات
    if (url.pathname === "/api/config") {
      if (!isAuthorized(request, secret)) return unauthorized(secret);

      if (request.method === "GET") {
        return json({
          config: redact(config),
          links: generateAllLinks(config, url.hostname),
          subUrl: subUrlOf(config),
        });
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const next = normalizeConfig(pickKnownKeys(body, config), url.hostname);
          const saved = normalizeConfig(await saveConfig(env, next), url.hostname);
          cache = null;
          return json({
            config: redact(saved),
            links: generateAllLinks(saved, url.hostname),
            subUrl: subUrlOf(saved),
          });
        } catch (err) {
          return json({ error: "ذخیره ناموفق بود: " + (err as Error).message }, 400);
        }
      }
    }

    // 4) پیش‌نمایش لینک‌ها بدون ذخیره
    if (url.pathname === "/api/preview" && request.method === "POST") {
      if (!isAuthorized(request, secret)) return unauthorized(secret);
      try {
        const body = await request.json();
        const cfg = normalizeConfig(pickKnownKeys(body, config), url.hostname);
        return json({ links: generateAllLinks(cfg, url.hostname), subUrl: subUrlOf(cfg) });
      } catch (err) {
        return json({ error: "JSON نامعتبر: " + (err as Error).message }, 400);
      }
    }

    // 5) QR Code (POST تا لینک‌ها در URL و لاگ‌ها نیایند)
    if (url.pathname === "/api/qr" && request.method === "POST") {
      if (!isAuthorized(request, secret)) return unauthorized(secret);
      try {
        const { data } = (await request.json()) as { data?: string };
        const svg = generateQrSvg(String(data ?? ""));
        if (!svg) return json({ error: "متن برای QR بیش از حد بلند است." }, 413);
        return new Response(svg, {
          headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" },
        });
      } catch {
        return json({ error: "درخواست نامعتبر." }, 400);
      }
    }

    // 6) لینک اشتراک
    if (url.pathname === subPath && request.method === "GET") {
      if (isUnset(config.subToken)) {
        return new Response("Subscription token is not configured", { status: 403 });
      }
      if (!safeEqual(url.searchParams.get("token") || "", config.subToken)) {
        return new Response("Invalid subscription token", { status: 403 });
      }
      const links = generateAllLinks(config, url.hostname);
      const raw = url.searchParams.get("raw") === "1";
      return new Response(raw ? links.subscriptionPlain : links.subscriptionBase64, {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // 7) هر مسیر دیگر: پاسخ خنثی (بدون نام پروژه)
    return new Response("Not found", { status: 404 });
  },
};
