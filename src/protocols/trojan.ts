import { connect } from "cloudflare:sockets";
import { ProxyConfig } from "../config/defaults";
import { resolveOutboundHost } from "./common";

async function sha224Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-224", bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function handleTrojanWebSocket(
  request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<Response> {
  const url = new URL(request.url);
  const expectedHash = await sha224Hex(config.trojanPassword);
  let initialized = false;
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;

  webSocket.accept();

  webSocket.addEventListener("message", async (event) => {
    if (!(event.data instanceof ArrayBuffer)) return;
    const data = new Uint8Array(event.data);

    if (initialized && writer) {
      try {
        await writer.write(data);
      } catch {}
      return;
    }

    // 56 بایت هگز SHA-224 + 2 بایت CRLF + حداقل 4 بایت آدرس/پورت
    if (data.byteLength < 62) {
      webSocket.close(1008, "Invalid Trojan packet");
      return;
    }

    const receivedHash = new TextDecoder().decode(data.slice(0, 56)).toLowerCase();
    if (receivedHash !== expectedHash.toLowerCase()) {
      webSocket.close(1008, "Trojan authentication failed");
      return;
    }

    let cursor = 56;
    if (data[cursor] === 0x0d && data[cursor + 1] === 0x0a) {
      cursor += 2;
    }

    // cmd (1 byte)
    cursor += 1;
    const addrType = data[cursor++];
    let targetHostname = "";

    if (addrType === 0x01) {
      targetHostname = Array.from(data.slice(cursor, cursor + 4)).join(".");
      cursor += 4;
    } else if (addrType === 0x03) {
      const len = data[cursor++];
      targetHostname = new TextDecoder().decode(data.slice(cursor, cursor + len));
      cursor += len;
    } else if (addrType === 0x04) {
      const parts: string[] = [];
      for (let i = 0; i < 16; i += 2) {
        parts.push(((data[cursor + i] << 8) | data[cursor + i + 1]).toString(16));
      }
      targetHostname = parts.join(":");
      cursor += 16;
    } else {
      webSocket.close(1008, "Unsupported Trojan address type");
      return;
    }

    const targetPort = (data[cursor] << 8) | data[cursor + 1];
    cursor += 2;

    if (data[cursor] === 0x0d && data[cursor + 1] === 0x0a) {
      cursor += 2;
    }

    initialized = true;
    const outboundHost = resolveOutboundHost(url, config.proxyIp, targetHostname);
    const tcpSocket = connect({ hostname: outboundHost, port: targetPort });
    writer = tcpSocket.writable.getWriter();

    const initialPayload = data.slice(cursor);
    if (initialPayload.byteLength > 0) {
      await writer.write(initialPayload);
    }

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
      } catch {}
    })();
  });

  return new Response(null, {
    status: 101,
    webSocket,
  } as ResponseInit & { webSocket: WebSocket });
}
