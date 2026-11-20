import type { ZiweiDisplayPalace, ZiweiDisplayStar, ZiweiViewModel } from "./ziwei-view-model.js";

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[character]!);

function starLabel(star: ZiweiDisplayStar) {
  return `${star.name.translated}${star.brightness.source ? ` · ${star.brightness.translated}` : ""}${star.mutagen ? ` · ${star.mutagen.translated}` : ""}`;
}

const VOID_STAR_SOURCES = new Set(["旬空", "截路", "空亡"]);

function palaceGroup(palace: ZiweiDisplayPalace) {
  const x = palace.position.column * 240;
  const y = palace.position.row * 180;
  // Legacy view models may lack a star list; a missing list is treated as empty for drawing only.
  const list = (value: unknown): ZiweiDisplayStar[] => (Array.isArray(value) ? (value as ZiweiDisplayStar[]) : []);
  const adjective = list(palace.adjectiveStars);
  const majorStars = list(palace.majorStars);
  const minorStars = list(palace.minorStars);
  const voidMarkers = adjective.filter((star) => VOID_STAR_SOURCES.has(star.name.source)).map((star) => star.name.translated);
  // A badge only appears when it differs from the palace name already printed.
  const soulBadge = palace.isSoulPalace && palace.name.translated !== "Mệnh";
  const bodyBadge = palace.isBodyPalace && palace.name.translated !== "Thân";
  const markers = `${soulBadge ? '<tspan class="badge">MỆNH</tspan>' : ""}${bodyBadge ? `<tspan class="badge">${soulBadge ? " " : ""}THÂN</tspan>` : ""}${voidMarkers.length ? `<tspan class="void">${soulBadge || bodyBadge ? " " : ""}${escapeXml(voidMarkers.join(" · "))}</tspan>` : ""}`;
  const noStars = [palace.majorStars, palace.minorStars, palace.adjectiveStars].every(Array.isArray) && majorStars.length + minorStars.length + adjective.length === 0;
  const noMajor = Array.isArray(palace.majorStars) && majorStars.length === 0;
  const visibleStars = [...majorStars, ...minorStars].slice(0, noMajor ? 4 : 5);
  const notes = noStars ? ["Không có sao"] : noMajor ? ["Vô chính diệu"] : [];
  const lines = [
    ...notes.map((note, index) => `<text x="${x + 12}" y="${y + 70 + index * 16}" class="star">${note}</text>`),
    ...visibleStars.map((star, index) => `<text x="${x + 12}" y="${y + 70 + (index + notes.length) * 16}" class="star${star.mutagen ? " mutagen" : ""}">${escapeXml(starLabel(star))}</text>`),
  ].join("");
  const footer = `ĐV ${palace.decadal.ageRange[0]}–${palace.decadal.ageRange[1]} · TS: ${palace.changsheng12.translated}`;
  return `<g id="ziwei-palace-${palace.index}" data-palace-index="${palace.index}" data-palace-name="${escapeXml(palace.name.source)}"><rect x="${x + 2}" y="${y + 2}" width="236" height="176" rx="8"/><text x="${x + 12}" y="${y + 27}" class="palace">${escapeXml(palace.name.translated)} · ${escapeXml(`${palace.heavenlyStem} ${palace.earthlyBranch}`)}</text><text x="${x + 12}" y="${y + 51}" class="markers">${markers}</text>${lines}<text x="${x + 12}" y="${y + 168}" class="decade">${escapeXml(footer)}</text></g>`;
}

/** Render a self-contained, responsive and script-free twelve-palace chart. */
export function renderZiweiSvg(viewModel: ZiweiViewModel, title = `Lá số Tử Vi — ${viewModel.subject.label}`) {
  const safeTitle = escapeXml(title);
  const description = `Lá số mười hai cung của ${viewModel.subject.label}. Bản thay thế văn bản đầy đủ được cung cấp kèm theo.`;
  const palaces = viewModel.palaces.map(palaceGroup).join("");
  const mutagens = viewModel.yearlyMutagens.map((item) => `${item.mutagen.translated}: ${item.starName.translated} (${item.palaceName.translated})`).join(" · ");
  const { solar, lunarVi, chineseVi } = viewModel.dates;
  // Legacy payloads may lack lunarVi/chineseVi: never fall back to the Han `lunar`/`chinese` strings.
  const dateLine = [solar, typeof lunarVi === "string" ? lunarVi : ""].filter(Boolean).join(" · ");
  const ganzhiLine = typeof chineseVi === "string" && chineseVi ? `<text x="480" y="288" text-anchor="middle" class="meta">${escapeXml(chineseVi)}</text>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" role="img" aria-labelledby="ziwei-title ziwei-description" preserveAspectRatio="xMidYMid meet"><title id="ziwei-title">${safeTitle}</title><desc id="ziwei-description">${escapeXml(description)}</desc><style>svg{background:#fffdf8;color:#211d18;font-family:system-ui,-apple-system,sans-serif}rect{fill:#fffaf0;stroke:#51483d;stroke-width:1.5}.palace{font-size:16px;font-weight:700;fill:#211d18}.markers{font-size:13px;font-weight:800;fill:#6b1f1f}.badge{paint-order:stroke;stroke:#fff;stroke-width:2px}.star{font-size:13px;fill:#28231e}.mutagen{font-weight:700;text-decoration:underline}.center{fill:#f2e8d8;stroke:#51483d;stroke-width:2}.meta-title{font-size:24px;font-weight:750;fill:#211d18}.meta{font-size:15px;fill:#28231e}.hoa{font-size:13px;font-weight:700;fill:#512323}.decade{font-size:11px;fill:#51483d}.void{font-size:12px;font-weight:600;fill:#51483d}@media(max-width:600px){.star{font-size:12px}.palace{font-size:14px}.meta{font-size:14px}}</style>${palaces}<g id="ziwei-central-metadata" data-panel="metadata"><rect class="center" x="242" y="182" width="476" height="356" rx="12"/><text x="480" y="225" text-anchor="middle" class="meta-title">${safeTitle}</text><text x="480" y="260" text-anchor="middle" class="meta">${escapeXml(dateLine)}</text>${ganzhiLine}<text x="480" y="326" text-anchor="middle" class="meta">${escapeXml(`${viewModel.identity.fiveElementsClass} · Mệnh chủ ${viewModel.identity.soulMainStar} · Thân chủ ${viewModel.identity.bodyMainStar}`)}</text><text x="480" y="350" text-anchor="middle" class="meta">${escapeXml(`Nạp Âm: ${viewModel.identity.mingNaYin}`)}</text><text x="480" y="378" text-anchor="middle" class="meta">${escapeXml(viewModel.time.summary)}</text><foreignObject x="270" y="402" width="420" height="125"><div xmlns="http://www.w3.org/1999/xhtml" class="hoa" style="text-align:center;line-height:1.5">${escapeXml(mutagens)}</div></foreignObject></g></svg>`;
  return { svg, plainText: viewModel.plainText, title, description };
}
