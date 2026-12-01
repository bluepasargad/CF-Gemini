import { connect } from "cloudflare:sockets";
import { ProxyConfig } from "../config/defaults";
import { resolveOutboundHost, TargetAddress } from "./common";

function uuidToBytes(uuid: string): Uint8Array | null {
  const hex = uuid.replace(/-/g, "").trim();
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return null;
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function parseVlessHeader(buf: Uint8Array, expectedUuid: string): TargetAddress | null {
  if (buf.byteLength < 22) return null;
  const expectedBytes = uuidToBytes(expectedUuid);
  if (!expectedBytes) return null;

  for (let i = 0; i < 16; i++) {
    if (buf[1 + i] !== expectedBytes[i]) return null;
  }

  const addonsLen = buf[17];
  const portOffset = 18 + addonsLen;
  if (buf.byteLength < portOffset + 4) return null;

  const port = (buf[portOffset] << 8) | buf[portOffset + 1];
  const addrType = buf[portOffset + 2];
  let cursor = portOffset + 3;
  let hostname = "";

  if (addrType === 1) {
    if (buf.byteLength < cursor + 4) return null;
    hostname = Array.from(buf.slice(cursor, cursor + 4)).join(".");
    cursor += 4;
  } else if (addrType === 2) {
    if (buf.byteLength < cursor + 1) return null;
    const domainLen = buf[cursor];
    cursor += 1;
    if (buf.byteLength < cursor + domainLen) return null;
    hostname = new TextDecoder().decode(buf.slice(cursor, cursor + domainLen));
    cursor += domainLen;
  } else if (addrType === 3) {
    if (buf.byteLength < cursor + 16) return null;
    const parts: string[] = [];
    for (let i = 0; i < 16; i += 2) {
      parts.push(((buf[cursor + i] << 8) | buf[cursor + i + 1]).toString(16));
    }
    hostname = parts.join(":");
    cursor += 16;
  } else {
    return null;
  }

  return { hostname, port, headerLength: cursor };
}

export async function handleVlessWebSocket(
  request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<Response> {
  const url = new URL(request.url);
  let initialized = false;
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;

  webSocket.accept();

  webSocket.addEventListener("message", async (event) => {
    try {
      if (!(event.data instanceof ArrayBuffer)) return;
      const data = new Uint8Array(event.data);

      if (initialized && writer) {
        await writer.write(data);
        return;
      }

      const parsed = parseVlessHeader(data, config.uuid);
      if (!parsed) {
        webSocket.close(1008, "Invalid VLESS header");
        return;
      }

      initialized = true;
      const outboundHost = resolveOutboundHost(url, config.proxyIp, parsed.hostname);
      const payload = data.slice(parsed.headerLength);

      webSocket.send(new Uint8Array([0, 0]));

      const socket = connect({ hostname: outboundHost, port: parsed.port });
      writer = socket.writable.getWriter();

      if (payload.byteLength > 0) {
        await writer.write(payload);
      }

      (async () => {
        try {
          const reader = socket.readable.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              webSocket.send(value);
            }
          }
        } catch {}
      })();
    } catch {
      try {
        webSocket.close(1011, "VLESS stream error");
      } catch {}
    }
  });

  return new Response(null, {
    status: 101,
    webSocket,
  } as ResponseInit & { webSocket: WebSocket });
}
