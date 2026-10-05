/** Wraps the bundled script and stylesheet into the single self-contained widget document. */
export function renderChartAppDocument(script: string, css: string): string {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inner Lens · Lá số</title>
<style>
${css}</style>
</head><body><main class="app"><header class="head"><div class="brand">內 · Inner Lens</div><span class="badge" id="system">Lá số</span></header><section id="root" aria-live="polite"><div class="empty">Đang chuẩn bị lá số…</div></section></main>
<script>
${script}</script></body></html>`;
}
