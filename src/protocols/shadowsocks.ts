import { ProxyConfig } from "../config/defaults";
import { cat, decodeEarlyData, parseSocksAddr, pickProxyIp, Tunnel } from "./common";

const KEY_SIZE: Record<string, number> = {
  "aes-128-gcm": 16,
  "aes-256-gcm": 32,
};

// EVP_BytesToKey با MD5 (روش استاندارد SS برای ساخت master key از password)
async function evpBytesToKey(password: string, len: number): Promise<Uint8Array> {
  const pw = new TextEncoder().encode(password);
  let prev = new Uint8Array(0);
  const parts: Uint8Array[] = [];
  let n = 0;
  while (n < len) {
    prev = new Uint8Array(await crypto.subtle.digest("MD5", cat(prev, pw)));
    parts.push(prev);
    n += 16;
  }
  return cat(...parts).slice(0, len);
}

// HKDF-SHA1 با info = "ss-subkey"
async function deriveSubKey(master: Uint8Array, salt: Uint8Array, len: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", master, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-1", salt, info: new TextEncoder().encode("ss-subkey") },
    base,
    len * 8
  );
  return crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["encrypt", "decrypt"]);
}

// nonce شمارنده‌ی little-endian ۱۲ بایتی؛ بعد از هر seal/open یکی زیاد می‌شود
class Aead {
  private nonce = new Uint8Array(12);
  constructor(private key: CryptoKey) {}

  private bump() {
    for (let i = 0; i < 12; i++) {
      this.nonce[i] = (this.nonce[i] + 1) & 0xff;
      if (this.nonce[i] !== 0) break;
    }
  }

  async open(data: Uint8Array): Promise<Uint8Array> {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: this.nonce, tagLength: 128 },
      this.key,
      data
    );
    this.bump();
    return new Uint8Array(plain);
  }

  async seal(data: Uint8Array): Promise<Uint8Array> {
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: this.nonce, tagLength: 128 },
      this.key,
      data
    );
    this.bump();
    return new Uint8Array(cipher);
  }
}

export async function handleShadowsocksWebSocket(
  request: Request,
  webSocket: WebSocket,
  config: ProxyConfig
): Promise<Response> {
  const url = new URL(request.url);
  const proxyIp = pickProxyIp(url, config.proxyIp);
  const protoHeader = request.headers.get("sec-websocket-protocol");

  webSocket.accept();

  const respond = (early?: Uint8Array | null) => {
    const init: ResponseInit & { webSocket: WebSocket } = { status: 101, webSocket };
    if (early && protoHeader) init.headers = { "Sec-WebSocket-Protocol": protoHeader };
    return new Response(null, init);
  };

  const keyLen = KEY_SIZE[config.ssCipher];
  if (!config.enableShadowsocks || !keyLen) {
    webSocket.close(1008, "disabled or unsupported cipher");
    return respond();
  }

  const master = await evpBytesToKey(config.ssPassword, keyLen);

  let buf: Uint8Array = new Uint8Array(0);
  let dec: Aead | null = null;
  let enc: Aead | null = null;
  let pendingLen = -1;
  let started = false;
  let chain: Promise<void> = Promise.resolve();

  // ارسال پاسخ رمزشده به کلاینت: salt (یک بار) سپس chunkها
  const sendToClient = async (data: Uint8Array) => {
    if (!enc) {
      const salt = crypto.getRandomValues(new Uint8Array(keyLen));
      enc = new Aead(await deriveSubKey(master, salt, keyLen));
      webSocket.send(salt);
    }
    for (let o = 0; o < data.length; o += 0x3fff) {
      const part = data.subarray(o, Math.min(o + 0x3fff, data.length));
      const len = new Uint8Array([part.length >> 8, part.length & 0xff]);
      const sealedLen = await enc.seal(len);
      const sealedPayload = await enc.seal(part);
      webSocket.send(cat(sealedLen, sealedPayload));
    }
  };

  const tunnel = new Tunnel(webSocket, proxyIp, undefined, sendToClient);

  const shutdown = (code = 1000, reason = "") => {
    try { webSocket.close(code, reason); } catch {}
    tunnel.close();
  };

  const onPayload = async (p: Uint8Array) => {
    if (started) {
      await tunnel.write(p);
      return;
    }
    const { host, port, next } = parseSocksAddr(p, 0);
    started = true;
    await tunnel.open(host, port, p.subarray(next));
  };

  const onData = async (chunk: Uint8Array) => {
    buf = cat(buf, chunk);

    if (!dec) {
      if (buf.length < keyLen) return;
      const salt = buf.slice(0, keyLen);
      dec = new Aead(await deriveSubKey(master, salt, keyLen));
      buf = buf.slice(keyLen);
    }

    while (true) {
      if (pendingLen < 0) {
        if (buf.length < 2 + 16) return;
        const l = await dec.open(buf.slice(0, 18));
        buf = buf.slice(18);
        pendingLen = ((l[0] << 8) | l[1]) & 0x3fff;
      }
      if (buf.length < pendingLen + 16) return;
      const payload = await dec.open(buf.slice(0, pendingLen + 16));
      buf = buf.slice(pendingLen + 16);
      pendingLen = -1;
      await onPayload(payload);
    }
  };

  const enqueue = (bytes: Uint8Array) => {
    chain = chain.then(() => onData(bytes)).catch(() => shutdown(1008, "error"));
  };

  const early = decodeEarlyData(protoHeader);
  if (early) enqueue(early);

  webSocket.addEventListener("message", (e) => {
    if (typeof e.data === "string") return;
    enqueue(new Uint8Array(e.data as ArrayBuffer));
  });
  webSocket.addEventListener("close", () => shutdown());
  webSocket.addEventListener("error", () => shutdown());

  return respond(early);
}
