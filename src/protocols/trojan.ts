import { ProxyConfig } from "../config/defaults";
import { decodeEarlyData, parseSocksAddr, pickProxyIp, Tunnel } from "./common";
import { sha224Hex } from "./sha224";

export async function handleTrojanWebSocket(
  request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<Response> {
  const url = new URL(request.url);
  const proxyIp = pickProxyIp(url, config.proxyIp);
  const protoHeader = request.headers.get("sec-websocket-protocol");
  const expected = sha224Hex(config.trojanPassword);

  webSocket.accept();

  const tunnel = new Tunnel(webSocket, proxyIp);
  let started = false;
  let chain: Promise<void> = Promise.resolve();

  const shutdown = (code = 1000, reason = "") => {
    try { webSocket.close(code, reason); } catch {}
    tunnel.close();
  };

  const onMessage = async (data: Uint8Array) => {
    if (started) {
      await tunnel.write(data);
      return;
    }

    // 56 هگز + CRLF + CMD + ATYP + حداقل آدرس/پورت
    if (data.byteLength < 62) throw new Error("short");

    const received = new TextDecoder().decode(data.subarray(0, 56)).toLowerCase();
    if (received !== expected) throw new Error("auth");

    if (data[56] !== 0x0d || data[57] !== 0x0a) throw new Error("crlf");
    if (data[58] !== 0x01) throw new Error("only CONNECT is supported");

    const { host, port, next } = parseSocksAddr(data, 59);
    const start = data[next] === 0x0d && data[next + 1] === 0x0a ? next + 2 : next;

    started = true;
    await tunnel.open(host, port, data.subarray(start));
  };

  const enqueue = (bytes: Uint8Array) => {
    chain = chain.then(() => onMessage(bytes)).catch(() => shutdown(1008, "error"));
  };

  const early = decodeEarlyData(protoHeader);
  if (early) enqueue(early);

  webSocket.addEventListener("message", (e) => {
    if (typeof e.data === "string") return;
    enqueue(new Uint8Array(e.data as ArrayBuffer));
  });
  webSocket.addEventListener("close", () => shutdown());
  webSocket.addEventListener("error", () => shutdown());

  const init: ResponseInit & { webSocket: WebSocket } = { status: 101, webSocket };
  if (early && protoHeader) init.headers = { "Sec-WebSocket-Protocol": protoHeader };
  return new Response(null, init);
}
