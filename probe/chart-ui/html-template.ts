const styles = `
:root{color-scheme:light dark;--bg:#fbf7ef;--ink:#27221c;--muted:#71685d;--line:#d9cdbd;--accent:#7b302d;--soft:#f0e5d5}
:root[data-theme="dark"]{--bg:#181613;--ink:#f5eee3;--muted:#c2b7a8;--line:#4f463b;--accent:#ee9b95;--soft:#332b22}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}
.app{padding:12px;max-width:720px}
h1{font-size:16px;margin:0 0 8px}
.row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
button{font:inherit;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink)}
button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:8px;font:12px/1.4 ui-monospace,monospace;margin:8px 0}
.samples{font:18px/1.5 "Noto Serif CJK SC","Songti SC","SimSun",serif}
.swatch{display:inline-block;width:48px;height:24px;border:1px solid var(--line);vertical-align:middle}
.sw-accent{background:var(--accent)}.sw-soft{background:var(--soft)}
`;

export function renderProbeHtml(script: string): string {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inner Lens · Probe</title>
<style>${styles}</style></head>
<body><main class="app" id="probe-root">
<h1>Inner Lens chart probe (dữ liệu hư cấu)</h1>
<div class="row">
<button id="btn-state" type="button">setWidgetState</button>
<button id="btn-fullscreen" type="button">Toàn màn hình</button>
<button id="btn-inline" type="button">Inline</button>
<button id="btn-network" type="button">Thử mạng</button>
<button id="btn-refresh" type="button">Làm mới</button>
</div>
<pre id="probe-report">Đang chờ…</pre>
<div class="samples">甲子 乙丑 丙寅 丁卯<br>Tử Vi · Bát Tự · Lục Hào — Mệnh, Thân, Quan Lộc</div>
<div>Màu mẫu: <span class="swatch sw-accent"></span> <span class="swatch sw-soft"></span></div>
</main>
<script>${script}</script></body></html>
`;
}
