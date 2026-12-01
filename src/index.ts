import panelHtml from "./panel/ui.html";
import { loadConfig, saveConfig, KvEnv } from "./storage/kvConfig";
import { generateAllLinks } from "./generator/links";
import { generateQrSvg } from "./generator/qr";
import { handleVlessWebSocket } from "./protocols/vless";
import { handleTrojanWebSocket } from "./protocols/trojan";
import { handleShadowsocksWebSocket } from "./protocols/shadowsocks";

export interface Env extends KvEnv {}

function isAuthorized(request: Request, expectedToken: string): boolean {
  if (!expectedToken || expectedToken === "change-me-panel-token") {
    // در صورت عدم تغییر توکن پیش‌فرض، برای سهولت شروع کار محلی اجازه می‌دهیم
    // اما در محیط تولید حتماً یک panelToken قوی در پنل تنظیم کنید.
    return true;
  }
  const url = new URL(request.url);
  const queryToken = url.searchParams.get("token");
  const headerToken = request.headers.get("x-panel-token");
  return queryToken === expectedToken || headerToken === expectedToken;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const config = await loadConfig(env);

    // 1) ارتقای اتصال به WebSocket برای پروتکل‌های VLESS / Trojan / Shadowsocks
    const upgradeHeader = request.headers.get("Upgrade");
    if (upgradeHeader && upgradeHeader.toLowerCase() === "websocket") {
      const pair = new WebSocketPair();
      const [clientWs, serverWs] = Object.values(pair);

      // تشخیص نوع پروتکل از طریق هدر یا مسیر (پیش‌فرض VLESS)
      const protoHint = (url.searchParams.get("proto") || "").toLowerCase();

      if (protoHint === "trojan" && config.enableTrojan) {
        return handleTrojanWebSocket(request, serverWs, config);
      }
      if (protoHint === "ss" && config.enableShadowsocks) {
        return handleShadowsocksWebSocket(request, serverWs, config);
      }
      if (config.enableVless) {
        return handleVlessWebSocket(request, serverWs, config);
      }

      serverWs.close(1008, "No enabled protocol matched");
      return new Response(null, {
        status: 101,
        webSocket: clientWs,
      } as ResponseInit & { webSocket: WebSocket });
    }

    const panelPath = env.PANEL_PATH || "/panel";
    const subPath = env.SUB_PATH || "/sub";

    // 2) نمایش پنل گرافیکی مدیریت
    if (url.pathname === panelPath && request.method === "GET") {
      return new Response(panelHtml, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    // 3) API خواندن و ذخیره تنظیمات پویا در KV
    if (url.pathname === "/api/config") {
      if (!isAuthorized(request, config.panelToken)) {
        return new Response(JSON.stringify({ error: "توکن پنل نامعتبر است." }), {
          status: 401,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }

      if (request.method === "GET") {
        return new Response(JSON.stringify({ config }), {
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const updated = await saveConfig(env, body);
          const links = generateAllLinks(updated);
          return new Response(JSON.stringify({ config: updated, links }), {
            headers: { "Content-Type": "application/json; charset=utf-8" },
          });
        } catch (err) {
          return new Response(
            JSON.stringify({ error: "فرمت JSON نامعتبر است: " + (err as Error).message }),
            {
              status: 400,
              headers: { "Content-Type": "application/json; charset=utf-8" },
            }
          );
        }
      }
    }

    // 4) تولید QR Code به صورت SVG
    if (url.pathname === "/api/qr" && request.method === "GET") {
      if (!isAuthorized(request, config.panelToken)) {
        return new Response("Unauthorized", { status: 401 });
      }
      const data = url.searchParams.get("data") || "";
      const svg = generateQrSvg(data, 6, 4);
      return new Response(svg, {
        headers: {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    // 5) تحویل لینک اشتراک (Subscription)
    if (url.pathname === subPath && request.method === "GET") {
      const token = url.searchParams.get("token") || "";
      if (config.subToken && token !== config.subToken) {
        return new Response("Invalid subscription token", { status: 403 });
      }

      const links = generateAllLinks(config);
      const isRaw = url.searchParams.get("raw") === "1";

      return new Response(isRaw ? links.subscriptionPlain : links.subscriptionBase64, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    // 6) پاسخ پیش‌فرض سلامت سرویس
    return new Response("CF-Gemini Worker is running.", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  },
};
