import { CLOSED_BLOCK_NOT_APPLICABLE, CLOSED_BLOCK_RULE_ID } from "./closed-block-text.js";
import { escapeHtml, REPORT_LABELS, resolveReportLocale, type ReportLabels, type ReportLocale } from "./report-i18n.js";

/**
 * The single authoritative markup builder for a validated/facts-only
 * interpretation output -- used both by the live MCP widget resource
 * (`renderReportAppHtml` in `report-app.ts`, via a build-time browser
 * bundle of this module, `REPORT_BROWSER_RENDERER_SOURCE`) and by the
 * standalone `renderInterpretationReport` export below. There is exactly
 * one rendering implementation; nothing here is duplicated for the two
 * call sites.
 *
 * This module assumes its `output` is already trustworthy: the widget's
 * client-side script independently re-validates schema and cross-field
 * report semantics before ever calling `renderReportBodyHtml`, and
 * `renderInterpretationReport` is documented as operating on an
 * already-validated `ValidatedInterpretationOutputV1`. Either way, this
 * module reads only `nextAction`, `calculationDigest`, `validatedReport`,
 * and `fallback` from its input -- a rejected candidate report is never
 * part of that set, so it can never reach the returned markup even if a
 * caller's payload (by bug or malice) carries one under another key.
 */

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item ?? "")) : [];
}

function idAttr(value: unknown, fallbackIndex: number): string {
  const raw = value === null || value === undefined || value === "" ? `item-${fallbackIndex}` : String(value);
  const slug = raw.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : `item-${fallbackIndex}`;
}

function metaRow(label: string, value: unknown, unavailable: boolean, L: ReportLabels): string {
  const valueHtml = unavailable
    ? `<span class="badge limit">${escapeHtml(L.unavailableValue)}</span>`
    : `<div>${escapeHtml(value)}</div>`;
  return `<div class="meta"><div class="label">${escapeHtml(label)}</div>${valueHtml}</div>`;
}

function textListHtml(values: unknown): string {
  const list = stringArray(values);
  if (list.length === 0) return `<p class="empty">—</p>`;
  return `<ul>${list.map((value) => `<li>${escapeHtml(value)}</li>`).join("")}</ul>`;
}

function evidenceRefHtml(ref: unknown, kind: "support" | "counter", index: number, L: ReportLabels, showRole = true): string {
  if (!isRecord(ref)) return "";
  const evidenceId = String(ref.evidenceId ?? `evidence-${index}`);
  const panelId = `evidence-panel-${idAttr(evidenceId, index)}-${kind}-${index}`;
  const rows: Array<[string, unknown]> = [
    ["factPath", ref.factPath],
    ["canonicalIds", Array.isArray(ref.canonicalIds) ? ref.canonicalIds.map((id) => String(id)).join(", ") : ""],
    ["methodCardId", ref.methodCardId],
    ["claimRuleId", ref.claimRuleId],
    ["temporalLayer", ref.temporalLayer],
    ["provenanceRef", ref.provenanceRef],
  ];
  const attributionId = typeof ref.attributionId === "string" && ref.attributionId !== "" ? ref.attributionId : undefined;
  const attributionMarker = attributionId === undefined
    ? ""
    : `<span class="badge attribution" data-attribution-id="${escapeHtml(attributionId)}" title="${escapeHtml(attributionId)}">${escapeHtml(L.attribution)}</span>`;
  return `<div class="audit" data-evidence-ref="${escapeHtml(evidenceId)}">` + attributionMarker +
    `<button type="button" class="evidence-toggle" aria-expanded="false" aria-controls="${escapeHtml(panelId)}">` +
    `${escapeHtml(L.audit)} · ${showRole ? `${escapeHtml(kind)} · ` : ""}${escapeHtml(evidenceId)}</button>` +
    `<div id="${escapeHtml(panelId)}" class="evidence-panel" hidden>` +
    rows.map(([key, value]) => `<div>${escapeHtml(key)}: ${escapeHtml(value)}</div>`).join("") +
    `</div></div>`;
}

function evidenceListHtml(refs: unknown, kind: "support" | "counter", L: ReportLabels, showRole = true): string {
  if (!Array.isArray(refs)) return "";
  return refs.map((ref, index) => evidenceRefHtml(ref, kind, index, L, showRole)).join("");
}

type DisplayDetail = {
  searchScope: string;
  machineCondition: string;
  variants: Array<{ sourceId: string; locator: string; quote: string }>;
  limits: string[];
};

type DisplayEntry = {
  attributionId: string;
  concordance: "agree" | "single-source";
  short: string;
  detail?: DisplayDetail;
  badges: string[];
};

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value !== "";
}

function readDisplayDetail(value: unknown): DisplayDetail | null {
  if (!isRecord(value)) return null;
  if (!nonEmptyString(value.searchScope) || !nonEmptyString(value.machineCondition)) return null;
  if (!Array.isArray(value.variants) || !Array.isArray(value.limits) || value.limits.length === 0) return null;
  const variants: DisplayDetail["variants"] = [];
  for (const variant of value.variants) {
    if (!isRecord(variant) || !nonEmptyString(variant.sourceId) || !nonEmptyString(variant.locator) || !nonEmptyString(variant.quote)) return null;
    variants.push({ sourceId: variant.sourceId, locator: variant.locator, quote: variant.quote });
  }
  if (!value.limits.every(nonEmptyString)) return null;
  return { searchScope: value.searchScope, machineCondition: value.machineCondition, variants, limits: [...value.limits] };
}

/**
 * Shape-checks the optional `attributionDisplays` key of a tool output, which
 * may be hostile. Every field is verified; a bad entry is dropped (never
 * repaired), and an absent or non-array key means "no displays". The first
 * well-formed entry per attributionId wins.
 */
export function readAttributionDisplays(output: unknown): Map<string, DisplayEntry> {
  const displays = new Map<string, DisplayEntry>();
  const list = isRecord(output) ? output.attributionDisplays : undefined;
  if (!Array.isArray(list)) return displays;
  for (const item of list) {
    if (!isRecord(item) || !nonEmptyString(item.attributionId) || displays.has(item.attributionId)) continue;
    if (item.concordance !== "agree" && item.concordance !== "single-source") continue;
    if (!nonEmptyString(item.short)) continue;
    if (!Array.isArray(item.badges) || item.badges.length === 0 || !item.badges.every(nonEmptyString)) continue;
    const entry: DisplayEntry = {
      attributionId: item.attributionId,
      concordance: item.concordance,
      short: item.short,
      badges: [...item.badges],
    };
    if (item.detail !== undefined) {
      const detail = readDisplayDetail(item.detail);
      if (detail === null) continue;
      entry.detail = detail;
    }
    displays.set(entry.attributionId, entry);
  }
  return displays;
}

function attributionLayersHtml(display: DisplayEntry, L: ReportLabels): string {
  const badges = display.badges.map((badge) => `<span class="badge">${escapeHtml(badge)}</span>`).join("");
  let detailHtml = "";
  if (display.detail !== undefined) {
    const detail = display.detail;
    const variants = detail.variants.length === 0
      ? `<p class="empty">—</p>`
      : `<ul>${detail.variants.map((variant) =>
        `<li>${escapeHtml(variant.sourceId)} · ${escapeHtml(variant.locator)}: ${escapeHtml(variant.quote)}</li>`).join("")}</ul>`;
    detailHtml = `<details class="attribution-detail">` +
      `<summary>${escapeHtml(L.attrDetailSummary)}</summary>` +
      `<div class="label">${escapeHtml(L.attrScope)}</div><p>${escapeHtml(detail.searchScope)}</p>` +
      `<div class="label">${escapeHtml(L.attrMachine)}</div><p>${escapeHtml(detail.machineCondition)}</p>` +
      `<div class="label">${escapeHtml(L.attrVariants)}</div>${variants}` +
      `<div class="label">${escapeHtml(L.attrLimits)}</div>${textListHtml(detail.limits)}` +
      `</details>`;
  }
  return `<section class="attribution-layers" data-attribution-id="${escapeHtml(display.attributionId)}">` +
    `<div>${badges}</div><p class="attribution-short">${escapeHtml(display.short)}</p>${detailHtml}</section>`;
}

function citedAttributionLayersHtml(block: UnknownRecord, displays: Map<string, DisplayEntry>, L: ReportLabels): string {
  if (displays.size === 0) return "";
  const seen = new Set<string>();
  let html = "";
  for (const refs of [block.supportingEvidence, block.counterEvidence]) {
    if (!Array.isArray(refs)) continue;
    for (const ref of refs) {
      if (!isRecord(ref) || !nonEmptyString(ref.attributionId) || seen.has(ref.attributionId)) continue;
      const display = displays.get(ref.attributionId);
      if (display === undefined) continue;
      seen.add(ref.attributionId);
      html += attributionLayersHtml(display, L);
    }
  }
  return html;
}

/**
 * Closed structural block (wave 2b, approved E3, tightened by S3): the claim rule is the closed block's AND both
 * expressions equal the neutral sentence N of the report language, so the domain badge (the id is only a routing key) and the favorable/adverse, support level, activation conditions and observable signals panels have no
 * content and are hidden. Anything else shows every panel.
 */
function isClosedBlock(block: UnknownRecord, language: ReportLocale): boolean {
  const neutral = CLOSED_BLOCK_NOT_APPLICABLE[language];
  return block.claimRuleId === CLOSED_BLOCK_RULE_ID && block.favorableExpression === neutral && block.adverseExpression === neutral;
}

function materialBlockHtml(block: unknown, L: ReportLabels, displays: Map<string, DisplayEntry>, language: ReportLocale): string {
  if (!isRecord(block)) return "";
  const claimId = String(block.claimId ?? "");
  const closed = isClosedBlock(block, language);
  const supportBadge = closed ? "" : `<span class="badge">${escapeHtml(L.support)}: ${escapeHtml(block.supportLevel)}</span>`;
  const expressions = closed ? "" :
    `<div class="expressions">` +
    `<div class="card"><div class="label">${escapeHtml(L.favorable)}</div><p>${escapeHtml(block.favorableExpression)}</p></div>` +
    `<div class="card"><div class="label">${escapeHtml(L.adverse)}</div><p>${escapeHtml(block.adverseExpression)}</p></div>` +
    `</div>`;
  const conditionsAndSignals = closed ? "" :
    `<div class="label">${escapeHtml(L.conditions)}</div>${textListHtml(block.activationConditions)}` +
    `<div class="label">${escapeHtml(L.signals)}</div>${textListHtml(block.observableSignals)}`;
  return `<article class="claim" data-claim-id="${escapeHtml(claimId)}">` +
    (closed ? "" : `<div><span class="badge">${escapeHtml(block.domain)}</span>${supportBadge}</div>`) +
    `<h3>${escapeHtml(block.centralFinding)}</h3>` +
    `<div class="label">${escapeHtml(L.mechanism)}</div><p>${escapeHtml(block.mechanism)}</p>` +
    expressions +
    conditionsAndSignals +
    `<div class="label">${escapeHtml(L.limits)}</div>${textListHtml(block.limitations)}` +
    evidenceListHtml(block.supportingEvidence, "support", L, !closed) +
    evidenceListHtml(block.counterEvidence, "counter", L) +
    citedAttributionLayersHtml(block, displays, L) +
    `</article>`;
}

function materialSectionHtml(title: string, sectionKey: string, blocks: unknown, L: ReportLabels, displays: Map<string, DisplayEntry>, language: ReportLocale): string {
  const list = Array.isArray(blocks) ? blocks : [];
  const body = list.length === 0
    ? `<span class="badge limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((block) => materialBlockHtml(block, L, displays, language)).join("");
  return `<section class="section" data-section="${escapeHtml(sectionKey)}"><h2>${escapeHtml(title)}</h2>${body}</section>`;
}

function timelineSectionHtml(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="badge limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="card">` +
        `<h3>${escapeHtml(item.window)}</h3>` +
        `<span class="badge">${escapeHtml(item.layer)}</span><span class="badge">${escapeHtml(item.clarity)}</span>` +
        textListHtml(item.themes) + textListHtml(item.conditions) +
        `<p class="audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("");
  return `<section class="section" data-section="timeline"><h2>${escapeHtml(L.timeline)}</h2>${body}</section>`;
}

function scenariosSectionHtml(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="badge limit">${escapeHtml(L.unavailableValue)}</span>`
    : `<div class="card-grid">${list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="scenario">` +
        `<h3>${escapeHtml(item.branch)}</h3>` +
        textListHtml(item.triggers) + textListHtml(item.signals) +
        `<p>${escapeHtml(item.consequence)}</p><p>${escapeHtml(item.mitigation)}</p>` +
        `<p class="audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("")}</div>`;
  return `<section class="section" data-section="scenarios"><h2>${escapeHtml(L.scenarios)}</h2>${body}</section>`;
}

function actionsSectionHtml(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="badge limit">${escapeHtml(L.unavailableValue)}</span>`
    : `<div class="card-grid">${list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="action">` +
        `<span class="badge">${escapeHtml(item.kind)}</span>` +
        `<p>${escapeHtml(item.text)}</p>` +
        `<p class="audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("")}</div>`;
  return `<section class="section" data-section="actions"><h2>${escapeHtml(L.actions)}</h2>${body}</section>`;
}

function limitationsSectionHtml(values: unknown, digest: unknown, L: ReportLabels): string {
  return `<section class="section" data-section="limitations"><h2>${escapeHtml(L.limitations)}</h2>` +
    stringArray(values).map((value) => `<span class="badge limit">${escapeHtml(value)}</span>`).join("") +
    metaRow(L.digest, digest, false, L) +
    `</section>`;
}

function readingContractHeaderHtml(report: UnknownRecord, L: ReportLabels, hasClosedBlock: boolean): string {
  const readingContract = isRecord(report.readingContract) ? report.readingContract : {};
  const domains = stringArray(readingContract.domains);
  const target = readingContract.targetPeriod;
  const targetText = isRecord(target)
    ? `${String(target.start ?? "")} – ${String(target.end ?? "")} · ${String(target.granularity ?? "")}`
    : L.noTarget;
  return `<header class="hero"><h1>${escapeHtml(L.title)}</h1>` +
    // The requested domain id is only a routing key: a report with the closed block prints no domain line.
    (hasClosedBlock ? "" : `<p class="sub">${escapeHtml(domains.join(" · "))}</p>`) +
    `<div class="meta-grid">` +
    metaRow(L.schema, report.schemaVersion, false, L) +
    metaRow(L.system, report.system, false, L) +
    metaRow(L.calculation, report.calculationSchemaVersion, false, L) +
    metaRow(L.school, Array.isArray(report.schoolProfileIds) ? report.schoolProfileIds.join(", ") : "", false, L) +
    metaRow(L.confidence, report.inputConfidence, false, L) +
    metaRow(L.request, readingContract.requestType, false, L) +
    metaRow(L.language, readingContract.language, false, L) +
    metaRow(L.target, targetText, false, L) +
    `</div></header>`;
}

function renderValidatedBodyHtml(report: UnknownRecord, digest: unknown, L: ReportLabels, displays: Map<string, DisplayEntry>, locale: ReportLocale): string {
  // The block's own language decides which neutral sentence N applies; the chrome locale is only the fallback.
  const language = isRecord(report.readingContract) ? resolveReportLocale(report.readingContract.language ?? locale) : locale;
  return `<p class="status-line">${escapeHtml(L.status)}: ${escapeHtml(L.statusValidated)}</p>` +
    readingContractHeaderHtml(report, L, Array.isArray(report.domainAnalysis) && report.domainAnalysis.some((block) => isRecord(block) && isClosedBlock(block, language))) +
    materialSectionHtml(L.structuralDiagnosis, "structural-diagnosis", report.structuralDiagnosis, L, displays, language) +
    materialSectionHtml(L.domainAnalysis, "domain-analysis", report.domainAnalysis, L, displays, language) +
    timelineSectionHtml(report.timeline, L) +
    scenariosSectionHtml(report.scenarios, L) +
    actionsSectionHtml(report.recommendations, L) +
    limitationsSectionHtml(report.limitations, digest, L);
}

function renderFactsOnlyBodyHtml(fallback: UnknownRecord, digest: unknown, L: ReportLabels): string {
  const groups = Array.isArray(fallback.canonicalFactGroups) ? fallback.canonicalFactGroups : [];
  const factsBody = groups.map((group) => {
    if (!isRecord(group)) return "";
    const facts = Array.isArray(group.facts) ? group.facts : [];
    return `<article class="fact-group"><h3>${escapeHtml(group.temporalLayer)}</h3>` +
      facts.map((fact) => {
        if (!isRecord(fact)) return "";
        const evidenceId = String(fact.evidenceId ?? "");
        return `<div class="fact" data-evidence-ref="${escapeHtml(evidenceId)}">` +
          `<div>${escapeHtml(fact.factPath)}</div>` +
          `<div class="audit">evidenceId: ${escapeHtml(evidenceId)}</div>` +
          `<div class="audit">canonicalIds: ${escapeHtml(Array.isArray(fact.canonicalIds) ? fact.canonicalIds.join(", ") : "")}</div>` +
          `<div class="audit">provenanceRef: ${escapeHtml(fact.provenanceRef)}</div>` +
          `</div>`;
      }).join("") +
      `</article>`;
  }).join("");
  return `<header class="hero"><h1>${escapeHtml(L.factsOnlyTitle)}</h1>` +
    `<span class="badge limit">${escapeHtml(L.limits)}</span>` +
    // The mandated safety banner: this state exists specifically because a
    // candidate report was rejected, and only independently-verified
    // canonical facts are ever shown -- never the rejected candidate's prose.
    `<p class="sub">${escapeHtml(L.verifiedFactsBanner)}</p>` +
    `<div class="meta-grid">` +
    metaRow(L.schema, fallback.schemaVersion, false, L) +
    metaRow(L.subject, fallback.subjectLabel, false, L) +
    metaRow(L.system, fallback.system, false, L) +
    metaRow(L.calculation, fallback.calculationSchemaVersion, false, L) +
    metaRow(L.school, fallback.schoolProfileId, false, L) +
    metaRow(L.confidence, fallback.inputConfidence, false, L) +
    metaRow(L.timeBasis, fallback.timeBasis, fallback.timeBasis === null || fallback.timeBasis === undefined, L) +
    `</div></header>` +
    `<section class="section facts" data-section="facts"><h2>${escapeHtml(L.factGroups)}</h2>${factsBody}</section>` +
    limitationsSectionHtml(fallback.validationLimitations, digest, L);
}

/**
 * Renders the inner content (hero + sections) for a validated or
 * facts-only output -- the same fragment the live widget's `#root`
 * receives, and what `renderInterpretationReport` wraps into a full
 * document. Returns an empty string for `repair-once` or an unrecognized
 * payload; those two bounded, data-free states are handled directly by
 * each caller (they need no shared markup -- see `report-app.ts` and
 * `renderInterpretationReport` below).
 */
export function renderReportBodyHtml(output: unknown, locale: ReportLocale | string): string {
  const L = REPORT_LABELS[resolveReportLocale(locale)];
  const record = isRecord(output) ? output : {};
  if (record.nextAction === "render-validated" && isRecord(record.validatedReport)) {
    return renderValidatedBodyHtml(record.validatedReport, record.calculationDigest, L, readAttributionDisplays(record), resolveReportLocale(locale));
  }
  if (record.nextAction === "render-facts-only" && isRecord(record.fallback)) {
    return renderFactsOnlyBodyHtml(record.fallback, record.calculationDigest, L);
  }
  return "";
}

const REPORT_DOCUMENT_STYLE = `:root{color-scheme:light dark;--bg:#f7f3eb;--panel:#fffdf8;--ink:#29251f;--muted:#70685e;--line:#d7cdbf;--accent:#72413c;--soft:#eee5d8;--badge:#e7ddd0}*{box-sizing:border-box}html,body,.app,#root,.app *{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:break-word}body{margin:0;overflow-x:hidden;background:var(--bg);color:var(--ink);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,sans-serif}main{max-width:980px;margin:auto;padding:clamp(14px,3vw,28px)}.brand{font:700 20px Georgia,serif;margin-bottom:16px}.status{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:16px}.hero,.section{margin-bottom:18px}.hero{border-bottom:1px solid var(--line);padding-bottom:16px}h1{font:700 clamp(25px,5vw,40px) Georgia,serif;margin:0 0 8px}h2{font:700 21px Georgia,serif;margin:0 0 10px}h3{font-size:16px;margin:0 0 8px}.sub,.meta,.audit{color:var(--muted)}.meta-grid,.card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.meta,.card,.claim,.scenario,.action,.fact-group{border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px}.label{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}.badge{display:inline-block;border:1px solid var(--line);border-radius:999px;background:var(--badge);color:var(--ink);padding:3px 8px;margin:2px 5px 2px 0;font-size:12px}.badge.limit{border-style:dashed}.claim{margin:10px 0}.claim ul,.section ul{padding-left:20px}.expressions{display:grid;grid-template-columns:1fr 1fr;gap:10px}.audit{overflow-wrap:anywhere}.evidence-toggle{font:inherit;cursor:pointer;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:6px 10px;margin-top:8px}.evidence-panel{margin-top:6px}.attribution-layers{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.attribution-short{margin:6px 0}.attribution-detail summary{cursor:pointer;color:var(--accent)}.facts{display:grid;gap:10px}.fact{padding:8px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.empty{color:var(--muted);font-style:italic}.skip-link{position:absolute;left:8px;top:-48px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 12px;z-index:10}.skip-link:focus{top:8px}:focus-visible{outline:3px solid var(--accent);outline-offset:2px}@media(max-width:680px){.meta-grid,.card-grid,.expressions{grid-template-columns:1fr}main{padding:12px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}@media(prefers-color-scheme:dark){:root{--bg:#181613;--panel:#24201c;--ink:#f5eee4;--muted:#c2b7aa;--line:#50473c;--accent:#e7aaa2;--soft:#342d25;--badge:#3a3229}}`;

const REPORT_DOCUMENT_SCRIPT = `document.getElementById('root').addEventListener('click',function(event){var btn=event.target&&event.target.closest?event.target.closest('.evidence-toggle'):null;if(!btn)return;var expanded=btn.getAttribute('aria-expanded')==='true';btn.setAttribute('aria-expanded',String(!expanded));var panel=document.getElementById(btn.getAttribute('aria-controls'));if(panel)panel.hidden=expanded;});`;

/**
 * Renders one already-validated interpretation output (a validated report,
 * a facts-only fallback, an unrepaired candidate, or an unavailable/invalid
 * payload) as a complete, self-contained, accessible standalone HTML
 * document -- the same markup `renderReportBodyHtml` produces for the live
 * widget's `#root`, wrapped in a full document shell.
 *
 * `locale` controls UI chrome only -- canonical IDs, source locators, and
 * user-supplied names (e.g. `subjectLabel`) are always emitted exactly as
 * given, HTML-escaped but never translated or reworded.
 */
export function renderInterpretationReport(output: unknown, locale: ReportLocale | string): string {
  const chromeLocale = resolveReportLocale(locale);
  const L = REPORT_LABELS[chromeLocale];
  const record = isRecord(output) ? output : {};
  const nextAction = record.nextAction;

  let bodyHtml: string;
  if (nextAction === "render-validated" || nextAction === "render-facts-only") {
    bodyHtml = `<div id="root">${renderReportBodyHtml(output, locale)}</div>`;
  } else if (nextAction === "repair-once") {
    bodyHtml = `<div id="root"><div class="status" data-state="repair"><h1>${escapeHtml(L.repairTitle)}</h1><p>${escapeHtml(L.repairNote)}</p></div></div>`;
  } else {
    bodyHtml = `<div id="root"><div class="status" data-state="unavailable"><h1>${escapeHtml(L.unavailableTitle)}</h1><p>${escapeHtml(L.unavailableNote)}</p></div></div>`;
  }

  return `<!doctype html>
<html lang="${escapeHtml(chromeLocale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(L.documentTitle)}</title>
<style>${REPORT_DOCUMENT_STYLE}</style></head>
<body><a class="skip-link" href="#root">${escapeHtml(L.skipLink)}</a>
<main><div class="brand">${escapeHtml(L.brand)}</div>${bodyHtml}</main>
<script>${REPORT_DOCUMENT_SCRIPT}</script>
</body></html>`;
}
