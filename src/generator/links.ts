import { ProxyConfig, normalizeConfig, isUnset } from "../config/defaults";

export interface GeneratedLinks {
  vless?: string;
  trojan?: string;
  shadowsocks?: string;
  all: string[];
  subscriptionPlain: string;
  subscriptionBase64: string;
}

type Proto = "vless" | "trojan" | "ss";

// proto در path قرار می‌گیرد تا index.ts هندلر درست را انتخاب کند
function buildWsPath(cfg: ProxyConfig, proto: Proto): string {
  const base = cfg.wsPath === "/" ? "/" : cfg.wsPath.replace(/\/+$/, "");
  const params = new URLSearchParams();
  if (cfg.proxyIp) params.set("proxyip", cfg.proxyIp);
  if (cfg.earlyData > 0) params.set("ed", String(cfg.earlyData));
  params.set("proto", proto);
  return `${base}?${params.toString()}`;
}

function wsQuery(cfg: ProxyConfig, proto: Proto, extra: string[] = []): string {
  return [
    ...extra,
    `path=${encodeURIComponent(buildWsPath(cfg, proto))}`,
    `security=tls`,
    `type=ws`,
    `host=${encodeURIComponent(cfg.workerHost)}`,
    `sni=${encodeURIComponent(cfg.sni)}`,
    `alpn=${encodeURIComponent("http/1.1")}`,
    `fp=chrome`,
  ].join("&");
}

export function buildVlessLink(cfg: ProxyConfig): string {
  const q = wsQuery(cfg, "vless", [`encryption=none`]);
  const remark = encodeURIComponent(`CF-Gemini-VLESS-${cfg.cleanIp}`);
  return `vless://${cfg.uuid}@${cfg.cleanIp}:${cfg.port}?${q}#${remark}`;
}

export function buildTrojanLink(cfg: ProxyConfig): string {
  const q = wsQuery(cfg, "trojan");
  const remark = encodeURIComponent(`CF-Gemini-Trojan-${cfg.cleanIp}`);
  return `trojan://${encodeURIComponent(cfg.trojanPassword)}@${cfg.cleanIp}:${cfg.port}?${q}#${remark}`;
}

// طبق SIP003، کاراکترهای \ ; = در مقدار گزینه‌ها باید escape شوند
const sip003Escape = (s: string) => s.replace(/[\\;=]/g, (m) => "\\" + m);

export function buildShadowsocksLink(cfg: ProxyConfig): string {
  const userInfo = toBase64UrlSafe(`${cfg.ssCipher}:${cfg.ssPassword}`);
  const path = buildWsPath(cfg, "ss");

  // v2ray-plugin: mux=0 ضروری است چون سرور ما mux نمی‌فهمد
  const plugin = encodeURIComponent(
    `v2ray-plugin;tls;mux=0;host=${sip003Escape(cfg.workerHost)};path=${sip003Escape(path)}`
  );
  // پارامترهای سبک Xray (برای v2rayN و مشابه) کنار plugin
  const q = `plugin=${plugin}&${wsQuery(cfg, "ss")}`;
  const remark = encodeURIComponent(`CF-Gemini-SS-${cfg.cleanIp}`);
  return `ss://${userInfo}@${cfg.cleanIp}:${cfg.port}/?${q}#${remark}`;
}

function toBase64UrlSafe(input: string): string {
  return toBase64Standard(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function toBase64Standard(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function generateAllLinks(
  rawConfig?: Partial<ProxyConfig>,
  fallbackHost = ""
): GeneratedLinks {
  const cfg = normalizeConfig(rawConfig, fallbackHost);
  const links: GeneratedLinks = { all: [], subscriptionPlain: "", subscriptionBase64: "" };

  if (cfg.enableVless && !isUnset(cfg.uuid)) {
    links.vless = buildVlessLink(cfg);
    links.all.push(links.vless);
  }
  if (cfg.enableTrojan && !isUnset(cfg.trojanPassword)) {
    links.trojan = buildTrojanLink(cfg);
    links.all.push(links.trojan);
  }
  if (cfg.enableShadowsocks && !isUnset(cfg.ssPassword)) {
    links.shadowsocks = buildShadowsocksLink(cfg);
    links.all.push(links.shadowsocks);
  }

  links.subscriptionPlain = links.all.join("\n");
  links.subscriptionBase64 = toBase64Standard(links.subscriptionPlain);
  return links;
}
