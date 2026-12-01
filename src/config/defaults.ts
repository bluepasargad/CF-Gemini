export type SsCipher = "aes-128-gcm" | "aes-256-gcm" | "chacha20-ietf-poly1305";

export interface ProxyConfig {
  // امنیتی و دسترسی به پنل و ساب
  panelToken: string;
  subToken: string;

  // هویت کاربران و پروتکل‌ها
  uuid: string;
  trojanPassword: string;
  ssPassword: string;
  ssCipher: SsCipher;

  // فعال بودن پروتکل‌ها
  enableVless: boolean;
  enableTrojan: boolean;
  enableShadowsocks: boolean;

  // تنظیمات مسیر کلودفلر و جمینی (قابل تغییر در پنل بدون نیاز به ویرایش کد)
  workerHost: string;
  sni: string;
  cleanIp: string;        // آدرس ورودی (مثلا Clean IP کلودفلر مثل 104.24.67.4)
  port: number;           // پورت اتصال (مثلا 443)
  proxyIp: string;        // آی‌پی خروجی اصلی برای عبور از محدودیت جمینی
  backupProxyIps: string[]; // لیست پروکسی آی‌پی‌های جایگزین برای سوئیچ سریع
  wsPath: string;         // مسیر WebSocket
  earlyData: number;      // مقدار ed برای WebSocket (مثلا 2560)
}

export const DEFAULT_CONFIG: ProxyConfig = {
  panelToken: "change-me-panel-token",
  subToken: "change-me-sub-token",

  uuid: "f5e02a70-593c-4037-926d-8576c5884874",
  trojanPassword: "change-me-trojan-password",
  ssPassword: "change-me-ss-password",
  ssCipher: "aes-128-gcm",

  enableVless: true,
  enableTrojan: true,
  enableShadowsocks: true,

  workerHost: "user-svc-f053eb-edg.mlm-0b81ee30.workers.dev",
  sni: "user-svc-f053eb-edg.mlm-0b81ee30.workers.dev",
  cleanIp: "104.24.67.4",
  port: 443,
  proxyIp: "84.235.245.65",
  backupProxyIps: ["84.235.245.65"],
  wsPath: "/",
  earlyData: 2560,
};

/**
 * استانداردسازی تنظیمات ورودی از پنل:
 * 1) حروف بزرگ در host و sni را به کوچک تبدیل می‌کند تا خطای handshake رخ ندهد.
 * 2) پورت و earlyData را به عدد معتبر محدود می‌کند.
 */
export function normalizeConfig(partial?: Partial<ProxyConfig>): ProxyConfig {
  const merged: ProxyConfig = {
    ...DEFAULT_CONFIG,
    ...(partial || {}),
  };

  const normalizedHost = (merged.workerHost || DEFAULT_CONFIG.workerHost)
    .trim()
    .toLowerCase();
  const normalizedSni = (merged.sni || normalizedHost).trim().toLowerCase();

  let rawPath = (merged.wsPath || "/").trim();
  if (!rawPath.startsWith("/")) {
    rawPath = "/" + rawPath;
  }

  const cleanPort =
    Number.isInteger(merged.port) && merged.port >= 1 && merged.port <= 65535
      ? merged.port
      : DEFAULT_CONFIG.port;

  const cleanEd =
    Number.isInteger(merged.earlyData) && merged.earlyData >= 0
      ? merged.earlyData
      : DEFAULT_CONFIG.earlyData;

  const backups = Array.isArray(merged.backupProxyIps)
    ? merged.backupProxyIps.map((ip) => ip.trim()).filter(Boolean)
    : DEFAULT_CONFIG.backupProxyIps;

  return {
    ...merged,
    workerHost: normalizedHost,
    sni: normalizedSni,
    cleanIp: (merged.cleanIp || DEFAULT_CONFIG.cleanIp).trim(),
    proxyIp: (merged.proxyIp || DEFAULT_CONFIG.proxyIp).trim(),
    backupProxyIps: backups,
    wsPath: rawPath,
    port: cleanPort,
    earlyData: cleanEd,
  };
}
