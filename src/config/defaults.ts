export type SsCipher = "aes-128-gcm" | "aes-256-gcm";
export const SS_CIPHERS: SsCipher[] = ["aes-128-gcm", "aes-256-gcm"];

export interface ProxyConfig {
  panelToken: string;
  subToken: string;

  uuid: string;
  trojanPassword: string;
  ssPassword: string;
  ssCipher: SsCipher;

  enableVless: boolean;
  enableTrojan: boolean;
  enableShadowsocks: boolean;

  workerHost: string;
  sni: string;
  cleanIp: string;
  port: number;
  proxyIp: string;
  backupProxyIps: string[];
  wsPath: string;
  earlyData: number;
}

// مقدار خالی یا "change-me..." یعنی تنظیم نشده
export function isUnset(v?: string | null): boolean {
  const s = (v ?? "").trim();
  return s === "" || s.startsWith("change-me");
}

// عمداً هیچ رمز یا UUID واقعی در کد نیست (ریپو public است)
export const DEFAULT_CONFIG: ProxyConfig = {
  panelToken: "",
  subToken: "",

  uuid: "",
  trojanPassword: "",
  ssPassword: "",
  ssCipher: "aes-256-gcm",

  enableVless: true,
  enableTrojan: true,
  enableShadowsocks: true,

  workerHost: "",
  sni: "",
  cleanIp: "",
  port: 443,
  proxyIp: "",
  backupProxyIps: [],
  wsPath: "/",
  earlyData: 2560,
};

const str = (v: unknown) => String(v ?? "").trim();

/**
 * استانداردسازی تنظیمات:
 * - host و sni به حروف کوچک
 * - اگر workerHost خالی بود از fallbackHost (دامنه‌ی فعلی Worker) استفاده می‌شود
 * - پورت و earlyData عدد معتبر
 * - cipher فقط یکی از دو حالت AES-GCM (ChaCha20 در Web Crypto نیست)
 */
export function normalizeConfig(
  partial?: Partial<ProxyConfig>,
  fallbackHost = ""
): ProxyConfig {
  const merged: ProxyConfig = { ...DEFAULT_CONFIG, ...(partial || {}) };

  const host = str(merged.workerHost || fallbackHost).toLowerCase();
  const sni = str(merged.sni || host).toLowerCase();

  let path = str(merged.wsPath) || "/";
  if (!path.startsWith("/")) path = "/" + path;

  const port = Number(merged.port);
  const ed = Number(merged.earlyData);

  const backups = Array.isArray(merged.backupProxyIps)
    ? merged.backupProxyIps.map(str).filter(Boolean)
    : [];

  return {
    ...merged,
    panelToken: str(merged.panelToken),
    subToken: str(merged.subToken),
    uuid: str(merged.uuid),
    trojanPassword: str(merged.trojanPassword),
    ssPassword: str(merged.ssPassword),
    ssCipher: SS_CIPHERS.includes(merged.ssCipher as SsCipher)
      ? (merged.ssCipher as SsCipher)
      : "aes-256-gcm",
    enableVless: Boolean(merged.enableVless),
    enableTrojan: Boolean(merged.enableTrojan),
    enableShadowsocks: Boolean(merged.enableShadowsocks),
    workerHost: host,
    sni,
    cleanIp: str(merged.cleanIp) || host,
    proxyIp: str(merged.proxyIp),
    backupProxyIps: backups,
    wsPath: path,
    port: Number.isInteger(port) && port >= 1 && port <= 65535 ? port : 443,
    earlyData: Number.isInteger(ed) && ed >= 0 ? ed : 2560,
  };
}
