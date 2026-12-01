import { ProxyConfig, normalizeConfig } from "../config/defaults";

export interface GeneratedLinks {
  vless?: string;
  trojan?: string;
  shadowsocks?: string;
  all: string[];
  subscriptionPlain: string;
  subscriptionBase64: string;
}

function buildWsPathWithProxy(config: ProxyConfig): string {
  const base = config.wsPath === "/" ? "/" : config.wsPath.replace(/\/+$/, "");
  const params = new URLSearchParams();

  if (config.proxyIp) {
    params.set("proxyip", config.proxyIp);
  }
  if (config.earlyData > 0) {
    params.set("ed", String(config.earlyData));
  }

  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function buildVlessLink(cfg: ProxyConfig): string {
  const pathEncoded = encodeURIComponent(buildWsPathWithProxy(cfg));
  const query = [
    `path=${pathEncoded}`,
    `security=tls`,
    `encryption=none`,
    `type=ws`,
    `host=${encodeURIComponent(cfg.workerHost)}`,
    `sni=${encodeURIComponent(cfg.sni)}`,
  ].join("&");

  const remark = encodeURIComponent(`CF-Gemini-VLESS-${cfg.cleanIp}`);
  return `vless://${cfg.uuid}@${cfg.cleanIp}:${cfg.port}?${query}#${remark}`;
}

export function buildTrojanLink(cfg: ProxyConfig): string {
  const pathEncoded = encodeURIComponent(buildWsPathWithProxy(cfg));
  const query = [
    `path=${pathEncoded}`,
    `security=tls`,
    `type=ws`,
    `host=${encodeURIComponent(cfg.workerHost)}`,
    `sni=${encodeURIComponent(cfg.sni)}`,
  ].join("&");

  const remark = encodeURIComponent(`CF-Gemini-Trojan-${cfg.cleanIp}`);
  return `trojan://${encodeURIComponent(cfg.trojanPassword)}@${cfg.cleanIp}:${cfg.port}?${query}#${remark}`;
}

export function buildShadowsocksLink(cfg: ProxyConfig): string {
  const userInfo = `${cfg.ssCipher}:${cfg.ssPassword}`;
  const encodedUserInfo = toBase64UrlSafe(userInfo);
  const pathEncoded = encodeURIComponent(buildWsPathWithProxy(cfg));

  // پارامتر plugin به‌صورت استاندارد برای WS+TLS در کلاینت‌های سازگار
  const pluginParam = encodeURIComponent(
    `v2ray-plugin;tls;host=${cfg.workerHost};path=${buildWsPathWithProxy(cfg)}`
  );
  const remark = encodeURIComponent(`CF-Gemini-SS-${cfg.cleanIp}`);

  return `ss://${encodedUserInfo}@${cfg.cleanIp}:${cfg.port}?plugin=${pluginParam}&ws_path=${pathEncoded}#${remark}`;
}

function toBase64UrlSafe(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function toBase64Standard(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function generateAllLinks(rawConfig?: Partial<ProxyConfig>): GeneratedLinks {
  const cfg = normalizeConfig(rawConfig);
  const links: GeneratedLinks = {
    all: [],
    subscriptionPlain: "",
    subscriptionBase64: "",
  };

  if (cfg.enableVless) {
    links.vless = buildVlessLink(cfg);
    links.all.push(links.vless);
  }
  if (cfg.enableTrojan) {
    links.trojan = buildTrojanLink(cfg);
    links.all.push(links.trojan);
  }
  if (cfg.enableShadowsocks) {
    links.shadowsocks = buildShadowsocksLink(cfg);
    links.all.push(links.shadowsocks);
  }

  links.subscriptionPlain = links.all.join("\n");
  links.subscriptionBase64 = toBase64Standard(links.subscriptionPlain);
  return links;
}
