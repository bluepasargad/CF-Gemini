import { connect } from "cloudflare:sockets";

export interface TargetAddress {
  hostname: string;
  port: number;
  headerLength: number;
}

/**
 * استخراج proxyip از URL درخواست (اولویت با query، سپس config)
 */
export function resolveOutboundHost(
  requestUrl: URL,
  defaultProxyIp: string,
  targetHost: string
): string {
  const fromQuery = requestUrl.searchParams.get("proxyip")?.trim();
  if (fromQuery) return fromQuery;
  if (defaultProxyIp && defaultProxyIp.trim().length > 0) {
    return defaultProxyIp.trim();
  }
  return targetHost;
}

/**
 * باز کردن سوکت TCP به مقصد یا Proxy IP و برقراری پل دوطرفه با WebSocket
 */
export async function bridgeWebSocketToTcp(
  webSocket: WebSocket,
  outboundHost: string,
  outboundPort: number,
  initialPayload?: Uint8Array
): Promise<void> {
  webSocket.accept();

  const tcpSocket = connect({
    hostname: outboundHost,
    port: outboundPort,
  });

  const writer = tcpSocket.writable.getWriter();

  if (initialPayload && initialPayload.byteLength > 0) {
    await writer.write(initialPayload);
  }

  // از WebSocket به TCP
  webSocket.addEventListener("message", async (event) => {
    try {
      if (event.data instanceof ArrayBuffer) {
        await writer.write(new Uint8Array(event.data));
      } else if (typeof event.data === "string") {
        await writer.write(new TextEncoder().encode(event.data));
      }
    } catch {
      try {
        webSocket.close(1011, "TCP write error");
      } catch {}
    }
  });

  webSocket.addEventListener("close", async () => {
    try {
      await writer.close();
    } catch {}
  });

  // از TCP به WebSocket
  (async () => {
    try {
      const reader = tcpSocket.readable.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          webSocket.send(value);
        }
      }
    } catch {
      // خطای احتمالی بسته‌شدن سوکت از سمت مقصد
    } finally {
      try {
        webSocket.close(1000, "Stream closed");
      } catch {}
    }
  })();
}
