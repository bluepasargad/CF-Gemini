import { ProxyConfig } from "../config/defaults";

/**
 * ماژول پروتکل Shadowsocks روی WebSocket
 * روش رمزنگاری انتخابی از پنل (config.ssCipher) در این نقطه در دسترس است.
 */
export async function handleShadowsocksWebSocket(
  _request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<Response> {
  webSocket.accept();

  if (!config.enableShadowsocks) {
    webSocket.close(1008, "Shadowsocks is disabled in panel");
    return new Response(null, {
      status: 101,
      webSocket,
    } as ResponseInit & { webSocket: WebSocket });
  }

  // در صورت استفاده از کلاینت‌های سازگار با SS+WS، فریم‌های رمزنگاری‌شده با config.ssCipher دریافت می‌شوند
  webSocket.addEventListener("message", () => {
    // جایگاه اتصال لایه AEAD بر اساس config.ssCipher و config.ssPassword
  });

  return new Response(null, {
    status: 101,
    webSocket,
  } as ResponseInit & { webSocket: WebSocket });
}
