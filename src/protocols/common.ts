import { connect } from "cloudflare:sockets";

export interface TargetAddress {
  hostname: string;
  port: number;
  headerLength: number;
}

export const cat = (...a: Uint8Array[]) => {
  const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of a) { o.set(x, p); p += x.length; }
  return o;
};

// ATYP(1) + ADDR + PORT(2) — فرمت مشترک Trojan و Shadowsocks
export function parseSocksAddr(d: Uint8Array, c: number) {
  const atyp = d[c++];
  let host: string;
  if (atyp === 0x01) { host = Array.from(d.subarray(c, c + 4)).join("."); c += 4; }
  else if (atyp === 0x03) { const n = d[c++]; host = new TextDecoder().decode(d.subarray(c, c + n)); c += n; }
  else if (atyp === 0x04) {
    const p: string[] = [];
    for (let i = 0; i < 16; i += 2) p.push(((d[c + i] << 8) | d[c + i + 1]).toString(16));
    host = p.join(":"); c += 16;
  } else throw new Error("bad atyp");
  const port = (d[c] << 8) | d[c + 1];
  return { host, port, next: c + 2 };
}

// Proxy IP فقط به‌عنوان fallback؛ اولویت با query، بعد config
export function pickProxyIp(url: URL, defaultProxyIp: string): string | undefined {
  const q = url.searchParams.get("proxyip")?.trim();
  if (q) return q;
  const d = defaultProxyIp?.trim();
  return d || undefined;
}

// Early data از هدر Sec-WebSocket-Protocol (base64url)
export function decodeEarlyData(h: string | null): Uint8Array | null {
  if (!h) return null;
  try {
    const bin = atob(h.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch { return null; }
}

export class Tunnel {
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private socket: Socket | null = null;
  private prefix: Uint8Array | null;
  private done = false;

  constructor(
    private ws: WebSocket,
    private proxyIp?: string,
    prefix?: Uint8Array,
    private send: (b: Uint8Array) => void | Promise<void> = (b) => ws.send(b)
  ) { this.prefix = prefix ?? null; }

  private async attach(host: string, port: number, first: Uint8Array) {
    const s = connect({ hostname: host, port });
    await s.opened;
    this.socket = s;
    this.writer = s.writable.getWriter();
    if (first.byteLength) await this.writer.write(first);
    return s;
  }

  // true یعنی دست‌کم یک بایت از مقصد رسید
  private async pump(s: Socket): Promise<boolean> {
    let got = false;
    const reader = s.readable.getReader();
    try {
      while (!this.done) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value?.byteLength) continue;
        got = true;
        if (this.prefix) { await this.send(cat(this.prefix, value)); this.prefix = null; }
        else await this.send(value);
      }
    } catch {}
    return got;
  }

  async open(host: string, port: number, first: Uint8Array) {
    const direct = await this.attach(host, port, first).catch(() => null);
    if (direct) {
      this.pump(direct).then(async (got) => {
        if (got || !this.proxyIp || this.done) return this.close();
        try {
          const p = await this.attach(this.proxyIp, port, first);
          await this.pump(p);
        } catch {}
        this.close();
      });
      return;
    }
    if (!this.proxyIp) throw new Error("connect failed");
    const p = await this.attach(this.proxyIp, port, first);
    this.pump(p).then(() => this.close());
  }

  write(data: Uint8Array) { return this.writer ? this.writer.write(data) : Promise.resolve(); }

  close() {
    if (this.done) return;
    this.done = true;
    try { this.ws.close(); } catch {}
    try { this.socket?.close(); } catch {}
  }
}
