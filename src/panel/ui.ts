export const PANEL_HTML = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CF-Gemini | پنل مدیریت پراکسی و اشتراک</title>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --card-2: #0b1220;
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-2: #22c55e;
      --border: #334155;
      --danger: #ef4444;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Tahoma, system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 20px;
    }
    .container { max-width: 1120px; margin: 0 auto; }
    .header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px 20px;
      margin-bottom: 18px;
    }
    .header h1 { margin: 0; font-size: 1.25rem; color: var(--accent); }
    .badge {
      font-size: 0.8rem;
      background: rgba(56, 189, 248, 0.14);
      color: var(--accent);
      border: 1px solid rgba(56, 189, 248, 0.35);
      padding: 4px 10px;
      border-radius: 999px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 18px;
    }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 18px;
      margin-bottom: 16px;
    }
    .card h2 {
      margin: 0 0 14px;
      font-size: 1rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 8px;
    }
    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 600px) { .row-2 { grid-template-columns: 1fr; } }
    .field { margin-bottom: 12px; }
    label {
      display: block;
      font-size: 0.85rem;
      color: var(--muted);
      margin-bottom: 5px;
    }
    input, select, textarea {
      width: 100%;
      background: var(--card-2);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 9px 11px;
      font-size: 0.9rem;
      direction: ltr;
      text-align: left;
    }
    textarea { min-height: 70px; resize: vertical; }
    .checks { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 12px; }
    .check-item { display: flex; align-items: center; gap: 6px; font-size: 0.9rem; }
    .check-item input { width: auto; }
    .btn-group { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
    button {
      cursor: pointer;
      border: none;
      border-radius: 9px;
      padding: 9px 14px;
      font-size: 0.88rem;
      font-family: inherit;
    }
    .btn-primary { background: var(--accent-2); color: #052e16; font-weight: bold; }
    .btn-secondary { background: var(--accent); color: #082f49; font-weight: bold; }
    .btn-ghost { background: var(--card-2); color: var(--text); border: 1px solid var(--border); }
    .status { margin-top: 10px; font-size: 0.86rem; min-height: 22px; }
    .ok { color: var(--accent-2); }
    .err { color: var(--danger); }
    .link-box {
      background: var(--card-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px;
      margin-bottom: 12px;
    }
    .link-box .title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.85rem;
      color: var(--accent);
      margin-bottom: 6px;
    }
    .link-code {
      direction: ltr;
      text-align: left;
      font-family: monospace;
      font-size: 0.78rem;
      word-break: break-all;
      color: #e2e8f0;
      max-height: 76px;
      overflow-y: auto;
    }
    .qr-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #ffffff;
      color: #0f172a;
      border-radius: 12px;
      padding: 14px;
      margin-top: 8px;
    }
    .qr-select { margin-bottom: 8px; }
    .backup-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .chip {
      background: var(--card-2);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 0.78rem;
      direction: ltr;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>CF-Gemini | مدیریت پویای پراکسی و جمینی</h1>
        <small style="color: var(--muted);">تغییر Clean IP، Proxy IP، Port و Host/SNI بدون نیاز به ویرایش کد Worker</small>
      </div>
      <span class="badge">VLESS • Trojan • Shadowsocks (WS+TLS)</span>
    </div>

    <div class="card">
      <div class="row-2">
        <div class="field" style="margin-bottom: 0;">
          <label>توکن دسترسی به پنل (Panel Token)</label>
          <input id="panelToken" type="password" placeholder="توکن پنل را وارد کنید" />
        </div>
        <div class="field" style="margin-bottom: 0;">
          <label>توکن لینک اشتراک (Subscription Token)</label>
          <input id="subToken" type="text" placeholder="توکن اشتراک" />
        </div>
      </div>
      <div class="btn-group">
        <button class="btn-secondary" onclick="loadFromServer()">بارگذاری تنظیمات از Worker</button>
      </div>
      <div id="statusMsg" class="status"></div>
    </div>

    <div class="grid">
      <div>
        <div class="card">
          <h2>۱. مسیر کلودفلر، DPI و خروجی جمینی</h2>
          <div class="row-2">
            <div class="field">
              <label>Clean IP / Address ورودی (مثلاً 104.24.67.4)</label>
              <input id="cleanIp" type="text" oninput="livePreview()" />
            </div>
            <div class="field">
              <label>پورت اتصال (Port - مثلاً 443)</label>
              <input id="port" type="number" min="1" max="65535" oninput="livePreview()" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>Proxy IP اصلی (خروجی سازگار با جمینی)</label>
              <input id="proxyIp" type="text" oninput="livePreview()" />
            </div>
            <div class="field">
              <label>Early Data (ed - مثلاً 2560)</label>
              <input id="earlyData" type="number" min="0" oninput="livePreview()" />
            </div>
          </div>

          <div class="field">
            <label>لیست Proxy IPهای جایگزین (هر مورد در یک خط)</label>
            <textarea id="backupProxyIps" oninput="renderBackupChips()"></textarea>
            <div id="backupChips" class="backup-chips"></div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>Worker Host (خودکار به حروف کوچک تبدیل می‌شود)</label>
              <input id="workerHost" type="text" oninput="normalizeHostSniInputs(false); livePreview();" />
            </div>
            <div class="field">
              <label>SNI (خودکار به حروف کوچک تبدیل می‌شود)</label>
              <input id="sni" type="text" oninput="normalizeHostSniInputs(true); livePreview();" />
            </div>
          </div>

          <div class="field">
            <label>مسیر WebSocket (WS Path)</label>
            <input id="wsPath" type="text" oninput="livePreview()" />
          </div>
        </div>

        <div class="card">
          <h2>۲. پروتکل‌ها و روش رمزنگاری</h2>
          <div class="checks">
            <label class="check-item"><input id="enableVless" type="checkbox" onchange="livePreview()" /> VLESS</label>
            <label class="check-item"><input id="enableTrojan" type="checkbox" onchange="livePreview()" /> Trojan</label>
            <label class="check-item"><input id="enableShadowsocks" type="checkbox" onchange="livePreview()" /> Shadowsocks</label>
          </div>

          <div class="row-2">
            <div class="field">
              <label>UUID (برای VLESS)</label>
              <input id="uuid" type="text" oninput="livePreview()" />
            </div>
            <div class="field">
              <label>رمز Trojan</label>
              <input id="trojanPassword" type="text" oninput="livePreview()" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>رمز Shadowsocks</label>
              <input id="ssPassword" type="text" oninput="livePreview()" />
            </div>
            <div class="field">
              <label>روش رمزنگاری Shadowsocks</label>
              <select id="ssCipher" onchange="livePreview()">
                <option value="aes-128-gcm">aes-128-gcm</option>
                <option value="aes-256-gcm">aes-256-gcm</option>
                <option value="chacha20-ietf-poly1305">chacha20-ietf-poly1305</option>
              </select>
            </div>
          </div>

          <div class="btn-group">
            <button class="btn-primary" onclick="saveToServer()">ذخیره نهایی در KV و به‌روزرسانی لینک‌ها</button>
            <button class="btn-ghost" onclick="livePreview()">بازسازی آنی پیش‌نمایش</button>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2>۳. لینک اشتراک و QR Code خودکار</h2>
          <div class="link-box">
            <div class="title">
              <span>لینک اشتراک (Subscription URL)</span>
              <button class="btn-ghost" style="padding:4px 8px;font-size:0.75rem;" onclick="copyText(subUrlEl.textContent)">کپی</button>
            </div>
            <div id="subUrl" class="link-code"></div>
          </div>

          <div class="field qr-select">
            <label>انتخاب خروجی برای نمایش QR Code:</label>
            <select id="qrTargetSelect" onchange="renderQr()">
              <option value="sub">لینک اشتراک (Subscription)</option>
              <option value="vless">لینک VLESS</option>
              <option value="trojan">لینک Trojan</option>
              <option value="ss">لینک Shadowsocks</option>
            </select>
          </div>

          <div id="qrBox" class="qr-wrap"></div>
        </div>

        <div class="card">
          <h2>۴. لینک‌های تکی تولیدشده</h2>
          <div class="link-box">
            <div class="title">
              <span>VLESS + WS + TLS</span>
              <button class="btn-ghost" style="padding:4px 8px;font-size:0.75rem;" onclick="copyText(vlessLinkEl.textContent)">کپی</button>
            </div>
            <div id="vlessLink" class="link-code"></div>
          </div>

          <div class="link-box">
            <div class="title">
              <span>Trojan + WS + TLS</span>
              <button class="btn-ghost" style="padding:4px 8px;font-size:0.75rem;" onclick="copyText(trojanLinkEl.textContent)">کپی</button>
            </div>
            <div id="trojanLink" class="link-code"></div>
          </div>

          <div class="link-box">
            <div class="title">
              <span>Shadowsocks + WS + TLS</span>
              <button class="btn-ghost" style="padding:4px 8px;font-size:0.75rem;" onclick="copyText(ssLinkEl.textContent)">کپی</button>
            </div>
            <div id="ssLink" class="link-code"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const $ = (id) => document.getElementById(id);
    const subUrlEl = $("subUrl");
    const vlessLinkEl = $("vlessLink");
    const trojanLinkEl = $("trojanLink");
    const ssLinkEl = $("ssLink");
    let currentLinksMap = { sub: "", vless: "", trojan: "", ss: "" };

    function setStatus(msg, isError = false) {
      const el = $("statusMsg");
      el.textContent = msg;
      el.className = "status " + (isError ? "err" : "ok");
    }

    function normalizeHostSniInputs(fromSni) {
      const hostInput = $("workerHost");
      const sniInput = $("sni");
      hostInput.value = hostInput.value.toLowerCase();
      sniInput.value = sniInput.value.toLowerCase();
      if (!fromSni && !sniInput.dataset.manual) {
        sniInput.value = hostInput.value;
      }
    }

    $("sni").addEventListener("input", () => {
      $("sni").dataset.manual = "true";
    });

    function getFormConfig() {
      const backups = $("backupProxyIps").value
        .split(/\\r?\\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        panelToken: $("panelToken").value.trim(),
        subToken: $("subToken").value.trim() || "sub-token",
        cleanIp: $("cleanIp").value.trim(),
        port: Number($("port").value) || 443,
        proxyIp: $("proxyIp").value.trim(),
        earlyData: Number($("earlyData").value) || 0,
        backupProxyIps: backups,
        workerHost: $("workerHost").value.trim().toLowerCase(),
        sni: ($("sni").value.trim() || $("workerHost").value.trim()).toLowerCase(),
        wsPath: $("wsPath").value.trim() || "/",
        enableVless: $("enableVless").checked,
        enableTrojan: $("enableTrojan").checked,
        enableShadowsocks: $("enableShadowsocks").checked,
        uuid: $("uuid").value.trim(),
        trojanPassword: $("trojanPassword").value.trim(),
        ssPassword: $("ssPassword").value.trim(),
        ssCipher: $("ssCipher").value
      };
    }

    function fillForm(cfg) {
      if (cfg.subToken) $("subToken").value = cfg.subToken;
      $("cleanIp").value = cfg.cleanIp || "";
      $("port").value = cfg.port || 443;
      $("proxyIp").value = cfg.proxyIp || "";
      $("earlyData").value = cfg.earlyData ?? 2560;
      $("backupProxyIps").value = (cfg.backupProxyIps || []).join("\\n");
      $("workerHost").value = (cfg.workerHost || "").toLowerCase();
      $("sni").value = (cfg.sni || "").toLowerCase();
      $("wsPath").value = cfg.wsPath || "/";
      $("enableVless").checked = Boolean(cfg.enableVless);
      $("enableTrojan").checked = Boolean(cfg.enableTrojan);
      $("enableShadowsocks").checked = Boolean(cfg.enableShadowsocks);
      $("uuid").value = cfg.uuid || "";
      $("trojanPassword").value = cfg.trojanPassword || "";
      $("ssPassword").value = cfg.ssPassword || "";
      $("ssCipher").value = cfg.ssCipher || "aes-128-gcm";
      renderBackupChips();
      livePreview();
    }

    function renderBackupChips() {
      const wrap = $("backupChips");
      wrap.innerHTML = "";
      const list = $("backupProxyIps").value
        .split(/\\r?\\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      for (const ip of list) {
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = "استفاده: " + ip;
        chip.onclick = () => {
          $("proxyIp").value = ip;
          livePreview();
          setStatus("Proxy IP به " + ip + " تغییر کرد (برای ذخیره دائمی، دکمه ذخیره در KV را بزنید).");
        };
        wrap.appendChild(chip);
      }
    }

    function buildWsPath(cfg) {
      const base = cfg.wsPath === "/" ? "/" : cfg.wsPath.replace(/\\/+$/, "");
      const params = new URLSearchParams();
      if (cfg.proxyIp) params.set("proxyip", cfg.proxyIp);
      if (cfg.earlyData > 0) params.set("ed", String(cfg.earlyData));
      const qs = params.toString();
      return qs ? \`\${base}?\${qs}\` : base;
    }

    function toBase64Url(str) {
      const bytes = new TextEncoder().encode(str);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
    }

    function livePreview() {
      const cfg = getFormConfig();
      const wsFull = buildWsPath(cfg);
      const pathEnc = encodeURIComponent(wsFull);
      const hostEnc = encodeURIComponent(cfg.workerHost);
      const sniEnc = encodeURIComponent(cfg.sni);

      const vless = cfg.enableVless
        ? \`vless://\${cfg.uuid}@\${cfg.cleanIp}:\${cfg.port}?path=\${pathEnc}&security=tls&encryption=none&type=ws&host=\${hostEnc}&sni=\${sniEnc}#\${encodeURIComponent("CF-Gemini-VLESS-" + cfg.cleanIp)}\`
        : "";

      const trojan = cfg.enableTrojan
        ? \`trojan://\${encodeURIComponent(cfg.trojanPassword)}@\${cfg.cleanIp}:\${cfg.port}?path=\${pathEnc}&security=tls&type=ws&host=\${hostEnc}&sni=\${sniEnc}#\${encodeURIComponent("CF-Gemini-Trojan-" + cfg.cleanIp)}\`
        : "";

      const ssUser = toBase64Url(\`\${cfg.ssCipher}:\${cfg.ssPassword}\`);
      const ssPlugin = encodeURIComponent(\`v2ray-plugin;tls;host=\${cfg.workerHost};path=\${wsFull}\`);
      const ss = cfg.enableShadowsocks
        ? \`ss://\${ssUser}@\${cfg.cleanIp}:\${cfg.port}?plugin=\${ssPlugin}&ws_path=\${pathEnc}#\${encodeURIComponent("CF-Gemini-SS-" + cfg.cleanIp)}\`
        : "";

      const subUrl = \`\${location.origin}/sub?token=\${encodeURIComponent(cfg.subToken)}\`;

      vlessLinkEl.textContent = vless || "(غیرفعال)";
      trojanLinkEl.textContent = trojan || "(غیرفعال)";
      ssLinkEl.textContent = ss || "(غیرفعال)";
      subUrlEl.textContent = subUrl;

      currentLinksMap = { sub: subUrl, vless, trojan, ss };
      renderQr();
    }

    function renderQr() {
      const target = $("qrTargetSelect").value;
      const val = currentLinksMap[target] || "";
      const qrBox = $("qrBox");
      if (!val || val.startsWith("(")) {
        qrBox.innerHTML = \`<div style="font-size:0.82rem;color:#334155;">موردی برای نمایش QR انتخاب نشده است.</div>\`;
        return;
      }
      qrBox.innerHTML = \`<img alt="QR Code" src="/api/qr?token=\${encodeURIComponent($("panelToken").value.trim())}&data=\${encodeURIComponent(val)}" style="max-width:220px;height:auto;" />\`;
    }

    async function loadFromServer() {
      const token = $("panelToken").value.trim();
      try {
        const res = await fetch(\`/api/config?token=\${encodeURIComponent(token)}\`);
        const data = await res.json();
        if (!res.ok) {
          setStatus(data.error || "خطا در بارگذاری تنظیمات", true);
          return;
        }
        fillForm(data.config);
        setStatus("تنظیمات با موفقیت از Worker بارگذاری شد.");
      } catch (err) {
        setStatus("ارتباط با سرور پنل برقرار نشد: " + err.message, true);
      }
    }

    async function saveToServer() {
      const cfg = getFormConfig();
      try {
        const res = await fetch(\`/api/config?token=\${encodeURIComponent(cfg.panelToken)}\`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cfg)
        });
        const data = await res.json();
        if (!res.ok) {
          setStatus(data.error || "خطا در ذخیره‌سازی تنظیمات", true);
          return;
        }
        fillForm(data.config);
        setStatus("تنظیمات در KV ذخیره شد و لینک‌ها و QR Code به‌روز شدند.");
      } catch (err) {
        setStatus("خطا در ارسال تنظیمات: " + err.message, true);
      }
    }

    async function copyText(text) {
      if (!text || text.startsWith("(")) return;
      try {
        await navigator.clipboard.writeText(text);
        setStatus("لینک با موفقیت کپی شد.");
      } catch {
        setStatus("کپی خودکار انجام نشد؛ متن را دستی انتخاب و کپی کنید.", true);
      }
    }

    loadFromServer();
  <\/script>
</body>
</html>`;
