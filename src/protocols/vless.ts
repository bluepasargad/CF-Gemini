import { ProxyConfig } from "../config/defaults";
import { decodeEarlyData, pickProxyIp, Tunnel } from "./common";

function uuidToBytes(uuid: string): Uint8Array | null {
  const hex = uuid.replace(/-/g, "").trim();
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return null;
  return Uint8Array.from({ length: 16 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
}

// ساختار هدر: Version(1) | UUID(16) | AddonsLen(1) | Addons | CMD(1) | Port(2) | ATYP(1) | Addr
function parseVless(buf: Uint8Array, uuid: Uint8Array) {
  if (buf.byteLength < 24) return null;
  for (let i = 0; i < 16; i++) {
    if (buf[1 + i] !== uuid[i]) return null;
  }

  const cmdIdx = 18 + buf[17];
  if (buf[cmdIdx] !== 0x01) return null; // فقط TCP
  const port = (buf[cmdIdx + 1] << 8) | buf[cmdIdx + 2];
  const atyp = buf[cmdIdx + 3];
  let c = cmdIdx + 4;
  let host: string;

  if (atyp === 1) {
    host = Array.from(buf.subarray(c, c + 4)).join(".");
    c += 4;
  } else if (atyp === 2) {
    const n = buf[c++];
    host = new TextDecoder().decode(buf.subarray(c, c + n));
    c += n;
  } else if (atyp === 3) {
    const p: string[] = [];
    for (let i = 0; i < 16; i += 2) {
      p.push(((buf[c + i] << 8) | buf[c + i + 1]).toString(16));
    }
    host = p.join(":");
    c += 16;
  } else {
    return null;
  }

  if (c > buf.byteLength) return null;
  return { version: buf[0], host, port, payload: buf.subarray(c) };
}

export async function handleVlessWebSocket(
  request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<void> {
  const url = new URL(request.url);
  const proxyIp = pickProxyIp(url, config.proxyIp);
  const uuid = uuidToBytes(config.uuid);
  const protoHeader = request.headers.get("sec-websocket-protocol");

  webSocket.accept();

  let tunnel: Tunnel | null = null;
  let chain: Promise<void> = Promise.resolve();

  const shutdown = (code = 1000, reason = "") => {
    try {
      webSocket.close(code, reason);
    } catch {}
    tunnel?.close();
  };

  const onMessage = async (data: Uint8Array) => {
    if (tunnel) {
      await tunnel.write(data);
      return;
    }
    const p = uuid && parseVless(data, uuid);
    if (!p) throw new Error("bad header");
    // پاسخ VLESS: [نسخه، 0] که همراه اولین داده‌ی مقصد ارسال می‌شود
    tunnel = new Tunnel(webSocket, proxyIp, new Uint8Array([p.version, 0]));
    await tunnel.open(p.host, p.port, p.payload);
  };

  const enqueue = (bytes: Uint8Array) => {
    chain = chain.then(() => onMessage(bytes)).catch(() => shutdown(1008, "error"));
  };

  // Early Data: اولین بسته (هدر VLESS) در Sec-WebSocket-Protocol می‌آید
  const early = decodeEarlyData(protoHeader);
  if (early) enqueue(early);

  webSocket.addEventListener("message", (e) => {
    if (typeof e.data === "string") return;
    enqueue(new Uint8Array(e.data as ArrayBuffer));
  });
  webSocket.addEventListener("close", () => shutdown());
  webSocket.addEventListener("error", () => shutdown());
}
