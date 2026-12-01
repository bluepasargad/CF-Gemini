// نکته: با String.raw نوشته شده تا نیازی به دوبل‌escape نباشد.
// داخل کد کلاینت از backtick و ${} استفاده نشده است.
export const PANEL_HTML = String.raw`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex,nofollow" />
  <title>پنل مدیریت</title>
  <style>
    :root {
      --bg: #0f172a; --card: #1e293b; --card-2: #0b1220; --text: #f8fafc; --muted: #94a3b8;
      --accent: #38bdf8; --accent-2: #22c55e; --border: #334155; --danger: #ef4444;
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Tahoma, system-ui, -apple-system, sans-serif; background: var(--bg);
           color: var(--text); line-height: 1.6; padding: 20px; }
    .container { max-width: 1120px; margin: 0 auto; }
    .header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
              background: var(--card); border: 1px solid var(--border); border-radius: 14px;
              padding: 16px 20px; margin-bottom: 18px; }
    .header h1 { margin: 0; font-size: 1.2rem; color: var(--accent); }
    .badge { font-size: .8rem; background: rgba(56,189,248,.14); color: var(--accent);
             border: 1px solid rgba(56,189,248,.35); padding: 4px 10px; border-radius: 999px; }
    .grid { display: grid; grid-template-columns: 1.15fr .85fr; gap: 18px; }
    @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px;
            padding: 18px; margin-bottom: 16px; }
    .card h2 { margin: 0 0 14px; font-size: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 600px) { .row-2 { grid-template-columns: 1fr; } }
    .field { margin-bottom: 12px; }
    label { display: block; font-size: .85rem; color: var(--muted); margin-bottom: 5px; }
    input, select, textarea { width: 100%; background: var(--card-2); color: var(--text);
            border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; font-size: .9rem;
            direction: ltr; text-align: left; }
    textarea { min-height: 70px; resize: vertical; }
    .with-btn { display: flex; gap: 6px; }
    .with-btn button { white-space: nowrap; }
    .checks { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 12px; }
    .check-item { display: flex; align-items: center; gap: 6px; font-size: .9rem; color: var(--text); margin: 0; }
    .check-item input { width: auto; }
    .btn-group { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
    button { cursor: pointer; border: none; border-radius: 9px; padding: 9px 14px; font-size: .88rem; font-family: inherit; }
    .btn-primary { background: var(--accent-2); color: #052e16; font-weight: bold; }
    .btn-secondary { background: var(--accent); color: #082f49; font-weight: bold; }
    .btn-ghost { background: var(--card-2); color: var(--text); border: 1px solid var(--border); }
    .btn-sm { padding: 4px 8px; font-size: .75rem; }
    .status { margin-top: 10px; font-size: .86rem; min-height: 22px; }
    .ok { color: var(--accent-2); } .err { color: var(--danger); }
    .link-box { background: var(--card-2); border: 1px solid var(--border); border-radius: 10px; padding: 10px; margin-bottom: 12px; }
    .link-box .title { display: flex; justify-content: space-between; align-items: center;
                       font-size: .85rem; color: var(--accent); margin-bottom: 6px; }
    .link-code { direction: ltr; text-align: left; font-family: monospace; font-size: .78rem;
                 word-break: break-all; color: #e2e8f0; max-height: 76px; overflow-y: auto; }
    .qr-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center;
               background: #fff; color: #0f172a; border-radius: 12px; padding: 14px; margin-top: 8px; min-height: 120px; }
    .qr-wrap svg { width: 240px; max-width: 100%; height: auto; }
    .backup-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .chip { background: var(--card-2); border: 1px solid var(--border); border-radius: 999px;
            padding: 4px 10px; font-size: .78rem; direction: ltr; cursor: pointer; }
    .hint { font-size: .78rem; color: var(--muted); margin-top: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>مدیریت پویای پراکسی</h1>
        <small style="color: var(--muted);">تغییر Clean IP، Proxy IP، Port و Host/SNI بدون ویرایش کد Worker</small>
      </div>
      <span class="badge">VLESS • Trojan • Shadowsocks (WS+TLS)</span>
    </div>

    <div class="card">
      <div class="row-2">
        <div class="field" style="margin-bottom:0;">
          <label>توکن دسترسی به پنل (همان Secret با نام PANEL_TOKEN)</label>
          <input id="panelToken" type="password" autocomplete="off" placeholder="توکن پنل" />
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>توکن لینک اشتراک (Subscription Token)</label>
          <div class="with-btn">
            <input id="subToken" type="text" placeholder="توکن اشتراک" />
            <button class="btn-ghost btn-sm" onclick="gen('subToken', 'tok')">تولید</button>
          </div>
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
          <h2>۱. مسیر کلودفلر و خروجی</h2>
          <div class="row-2">
            <div class="field">
              <label>Clean IP / Address ورودی</label>
              <input id="cleanIp" type="text" oninput="schedulePreview()" />
            </div>
            <div class="field">
              <label>پورت (مثلاً 443)</label>
              <input id="port" type="number" min="1" max="65535" oninput="schedulePreview()" />
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>Proxy IP (فقط وقتی اتصال مستقیم به مقصد جواب ندهد استفاده می‌شود)</label>
              <input id="proxyIp" type="text" oninput="schedulePreview()" />
            </div>
            <div class="field">
              <label>Early Data (ed - مثلاً 2560)</label>
              <input id="earlyData" type="number" min="0" oninput="schedulePreview()" />
            </div>
          </div>

          <div class="field">
            <label>لیست Proxy IPهای جایگزین (هر مورد در یک خط)</label>
            <textarea id="backupProxyIps" oninput="renderBackupChips()"></textarea>
            <div id="backupChips" class="backup-chips"></div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>Worker Host</label>
              <input id="workerHost" type="text" oninput="onHostInput()" />
            </div>
            <div class="field">
              <label>SNI</label>
              <input id="sni" type="text" oninput="onSniInput()" />
            </div>
          </div>

          <div class="field">
            <label>مسیر WebSocket (WS Path)</label>
            <input id="wsPath" type="text" oninput="schedulePreview()" />
          </div>
        </div>

        <div class="card">
          <h2>۲. پروتکل‌ها و اعتبارنامه‌ها</h2>
          <div class="checks">
            <label class="check-item"><input id="enableVless" type="checkbox" onchange="schedulePreview()" /> VLESS</label>
            <label class="check-item"><input id="enableTrojan" type="checkbox" onchange="schedulePreview()" /> Trojan</label>
            <label class="check-item"><input id="enableShadowsocks" type="checkbox" onchange="schedulePreview()" /> Shadowsocks</label>
          </div>

          <div class="row-2">
            <div class="field">
              <label>UUID (VLESS)</label>
              <div class="with-btn">
                <input id="uuid" type="text" oninput="schedulePreview()" />
                <button class="btn-ghost btn-sm" onclick="gen('uuid', 'uuid')">تولید</button>
              </div>
            </div>
            <div class="field">
              <label>رمز Trojan</label>
              <div class="with-btn">
                <input id="trojanPassword" type="text" oninput="schedulePreview()" />
                <button class="btn-ghost btn-sm" onclick="gen('trojanPassword', 'pw')">تولید</button>
              </div>
            </div>
          </div>

          <div class="row-2">
            <div class="field">
              <label>رمز Shadowsocks</label>
              <div class="with-btn">
                <input id="ssPassword" type="text" oninput="schedulePreview()" />
                <button class="btn-ghost btn-sm" onclick="gen('ssPassword', 'pw')">تولید</button>
              </div>
            </div>
            <div class="field">
              <label>روش رمزنگاری Shadowsocks</label>
              <select id="ssCipher" onchange="schedulePreview()">
                <option value="aes-256-gcm">aes-256-gcm</option>
                <option value="aes-128-gcm">aes-128-gcm</option>
              </select>
              <div class="hint">ChaCha20 روی Workers پشتیبانی نمی‌شود.</div>
            </div>
          </div>

          <div class="btn-group">
            <button class="btn-primary" onclick="saveToServer()">ذخیره در KV و به‌روزرسانی لینک‌ها</button>
            <button class="btn-ghost" onclick="preview()">بازسازی پیش‌نمایش</button>
          </div>
        </div>
      </div>

      <div>
        <div class="card">
          <h2>۳. لینک اشتراک و QR Code</h2>
          <div class="link-box">
            <div class="title">
              <span>لینک اشتراک</span>
              <button class="btn-ghost btn-sm" onclick="copyLink('sub')">کپی</button>
            </div>
            <div id="subUrl" class="link-code"></div>
          </div>

          <div class="field">
            <label>خروجی QR:</label>
            <select id="qrTargetSelect" onchange="renderQr()">
              <option value="sub">لینک اشتراک</option>
              <option value="vless">VLESS</option>
              <option value="trojan">Trojan</option>
              <option value="ss">Shadowsocks</option>
            </select>
          </div>
          <div id="qrBox" class="qr-wrap"></div>
        </div>

        <div class="card">
          <h2>۴. لینک‌های تکی</h2>
          <div class="link-box">
            <div class="title"><span>VLESS + WS + TLS</span>
              <button class="btn-ghost btn-sm" onclick="copyLink('vless')">کپی</button></div>
            <div id="vlessLink" class="link-code"></div>
          </div>
          <div class="link-box">
            <div class="title"><span>Trojan + WS + TLS</span>
              <button class="btn-ghost btn-sm" onclick="copyLink('trojan')">کپی</button></div>
            <div id="trojanLink" class="link-code"></div>
          </div>
          <div class="link-box">
            <div class="title"><span>Shadowsocks + WS + TLS</span>
              <button class="btn-ghost btn-sm" onclick="copyLink('ss')">کپی</button></div>
            <div id="ssLink" class="link-code"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    var $ = function (id) { return document.getElementById(id); };
    var links = { sub: "", vless: "", trojan: "", ss: "" };
    var lastHost = "";
    var previewTimer = null;
    var qrSeq = 0;

    function setStatus(msg, isError) {
      var el = $("statusMsg");
      el.textContent = msg;
      el.className = "status " + (isError ? "err" : "ok");
    }

    function token() { return $("panelToken").value.trim(); }

    function api(path, method, body) {
      return fetch(path, {
        method: method,
        headers: { "Content-Type": "application/json", "x-panel-token": token() },
        body: body ? JSON.stringify(body) : undefined
      });
    }

    function randomString(n) {
      var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
      var a = new Uint8Array(n);
      crypto.getRandomValues(a);
      var out = "";
      for (var i = 0; i < n; i++) out += chars[a[i] % chars.length];
      return out;
    }

    function gen(id, kind) {
      var v = kind === "uuid" ? crypto.randomUUID() : randomString(kind === "tok" ? 24 : 20);
      $(id).value = v;
      schedulePreview();
    }

    function onHostInput() {
      var h = $("workerHost");
      h.value = h.value.toLowerCase();
      var s = $("sni");
      if (s.value === "" || s.value === lastHost) s.value = h.value;
      lastHost = h.value;
      schedulePreview();
    }

    function onSniInput() {
      var s = $("sni");
      s.value = s.value.toLowerCase();
      schedulePreview();
    }

    function splitLines(v) {
      return v.split(/[\r\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    function getFormConfig() {
      var host = $("workerHost").value.trim().toLowerCase();
      return {
        subToken: $("subToken").value.trim(),
        cleanIp: $("cleanIp").value.trim(),
        port: Number($("port").value) || 443,
        proxyIp: $("proxyIp").value.trim(),
        earlyData: Number($("earlyData").value) || 0,
        backupProxyIps: splitLines($("backupProxyIps").value),
        workerHost: host,
        sni: ($("sni").value.trim() || host).toLowerCase(),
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
      var host = cfg.workerHost || location.hostname;
      $("subToken").value = cfg.subToken || "";
      $("cleanIp").value = cfg.cleanIp || "";
      $("port").value = cfg.port || 443;
      $("proxyIp").value = cfg.proxyIp || "";
      $("earlyData").value = cfg.earlyData == null ? 2560 : cfg.earlyData;
      $("backupProxyIps").value = (cfg.backupProxyIps || []).join("\n");
      $("workerHost").value = host.toLowerCase();
      $("sni").value = (cfg.sni || host).toLowerCase();
      lastHost = $("workerHost").value;
      $("wsPath").value = cfg.wsPath || "/";
      $("enableVless").checked = !!cfg.enableVless;
      $("enableTrojan").checked = !!cfg.enableTrojan;
      $("enableShadowsocks").checked = !!cfg.enableShadowsocks;
      $("uuid").value = cfg.uuid || "";
      $("trojanPassword").value = cfg.trojanPassword || "";
      $("ssPassword").value = cfg.ssPassword || "";
      $("ssCipher").value = cfg.ssCipher || "aes-256-gcm";
      renderBackupChips();
    }

    function renderBackupChips() {
      var wrap = $("backupChips");
      wrap.innerHTML = "";
      splitLines($("backupProxyIps").value).forEach(function (ip) {
        var chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = "استفاده: " + ip;
        chip.onclick = function () {
          $("proxyIp").value = ip;
          schedulePreview();
          setStatus("Proxy IP به " + ip + " تغییر کرد (برای ذخیره دائمی، دکمه ذخیره را بزنید).");
        };
        wrap.appendChild(chip);
      });
    }

    function showLinks(data) {
      var l = data.links || {};
      links = { sub: data.subUrl || "", vless: l.vless || "", trojan: l.trojan || "", ss: l.shadowsocks || "" };
      $("subUrl").textContent = links.sub;
      $("vlessLink").textContent = links.vless || "(غیرفعال یا تنظیم نشده)";
      $("trojanLink").textContent = links.trojan || "(غیرفعال یا تنظیم نشده)";
      $("ssLink").textContent = links.ss || "(غیرفعال یا تنظیم نشده)";
      renderQr();
    }

    function schedulePreview() {
      clearTimeout(previewTimer);
      previewTimer = setTimeout(preview, 350);
    }

    async function preview() {
      if (!token()) return;
      try {
        var res = await api("/api/preview", "POST", getFormConfig());
        var data = await res.json();
        if (!res.ok) { setStatus(data.error || "خطا در پیش‌نمایش", true); return; }
        showLinks(data);
      } catch (e) {
        setStatus("ارتباط با Worker برقرار نشد: " + e.message, true);
      }
    }

    async function renderQr() {
      var box = $("qrBox");
      var val = links[$("qrTargetSelect").value] || "";
      var my = ++qrSeq;
      if (!val) {
        box.textContent = "موردی برای نمایش QR وجود ندارد.";
        return;
      }
      try {
        var res = await api("/api/qr", "POST", { data: val });
        if (my !== qrSeq) return;
        if (!res.ok) {
          var err = await res.json().catch(function () { return {}; });
          box.textContent = err.error || "ساخت QR ناموفق بود.";
          return;
        }
        box.innerHTML = await res.text();
      } catch (e) {
        if (my === qrSeq) box.textContent = "ساخت QR ناموفق بود.";
      }
    }

    async function loadFromServer() {
      if (!token()) { setStatus("ابتدا توکن پنل را وارد کنید.", true); return; }
      try {
        var res = await api("/api/config", "GET");
        var data = await res.json();
        if (!res.ok) { setStatus(data.error || "خطا در بارگذاری تنظیمات", true); return; }
        try { sessionStorage.setItem("cfg_panel_token", token()); } catch (e) {}
        fillForm(data.config);
        showLinks(data);
        setStatus("تنظیمات با موفقیت بارگذاری شد.");
      } catch (e) {
        setStatus("ارتباط با Worker برقرار نشد: " + e.message, true);
      }
    }

    async function saveToServer() {
      try {
        var res = await api("/api/config", "POST", getFormConfig());
        var data = await res.json();
        if (!res.ok) { setStatus(data.error || "خطا در ذخیره‌سازی", true); return; }
        fillForm(data.config);
        showLinks(data);
        setStatus("تنظیمات در KV ذخیره شد (اعمال کامل تا حدود ۳۰ ثانیه ممکن است طول بکشد).");
      } catch (e) {
        setStatus("خطا در ارسال تنظیمات: " + e.message, true);
      }
    }

    // کپی مطمئن: Clipboard API و در صورت شکست، textarea + execCommand
    async function copyText(text) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (e) {}
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    }

    async function copyLink(key) {
      var text = links[key];
      if (!text) { setStatus("لینکی برای کپی وجود ندارد.", true); return; }
      var ok = await copyText(text);
      if (ok) setStatus("کپی شد.");
      else {
        window.prompt("کپی خودکار انجام نشد؛ متن را دستی کپی کنید:", text);
      }
    }

    try {
      var saved = sessionStorage.getItem("cfg_panel_token");
      if (saved) { $("panelToken").value = saved; loadFromServer(); }
    } catch (e) {}
  </script>
</body>
</html>`;
