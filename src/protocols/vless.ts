import { ProxyConfig } from "../config/defaults";
import { bridgeWebSocketToTcp, resolveOutboundHost, TargetAddress } from "./common";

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
    // IPv4
    if (buf.byteLength < cursor + 4) return null;
    hostname = Array.from(buf.slice(cursor, cursor + 4)).join(".");
    cursor += 4;
  } else if (addrType === 2) {
    // Domain
    if (buf.byteLength < cursor + 1) return null;
    const domainLen = buf[cursor];
    cursor += 1;
    if (buf.byteLength < cursor + domainLen) return null;
    hostname = new TextDecoder().decode(buf.slice(cursor, cursor + domainLen));
    cursor += domainLen;
  } else if (addrType === 3) {
    // IPv6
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

  webSocket.accept();

  webSocket.addEventListener("message", async (event) => {
    if (initialized) return;
    if (!(event.data instanceof ArrayBuffer)) return;

    const data = new Uint8Array(event.data);
    const parsed = parseVlessHeader(data, config.uuid);
    if (!parsed) {
      webSocket.close(1008, "Invalid VLESS header");
      return;
    }

    initialized = true;
    const outboundHost = resolveOutboundHost(url, config.proxyIp, parsed.hostname);
    const payload = data.slice(parsed.headerLength);

    // پاسخ اولیه استاندارد VLESS (نسخه 0 + 0 بایت addons)
    webSocket.send(new Uint8Array([0, 0]));

    // باز کردن پل با سوکت خروجی
    const tcpSocket = await (async () => {
      // برای جلوگیری از دو بار accept کردن، مستقیم از منطق پل استفاده می‌کنیم
      return { outboundHost, port: parsed.port, payload };
    })();

    // اتصال مستقیم و ارسال payload اولیه
    const { connect } = await import("cloudflare:sockets");
    const socket = connect({ hostname: tcpSocket.outboundHost, port: tcpSocket.port });
    const writer = socket.writable.getWriter();
    if (tcpSocket.payload.byteLength > 0) {
      await writer.write(tcpSocket.payload);
    }

    webSocket.addEventListener("message", async (msgEvent) => {
      if (msgEvent.data instanceof ArrayBuffer) {
        try {
          await writer.write(new Uint8Array(msgEvent.data));
        } catch {}
      }
    });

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
  });

  // یک Response با status 101 برای ارتقای WebSocket برمی‌گردانیم
  return new Response(null, {
    status: 101,
    webSocket,
  } as ResponseInit & { webSocket: WebSocket });
}
