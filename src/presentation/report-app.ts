import {
  REPORT_BROWSER_TARGET_VALIDATOR_SOURCE,
  REPORT_BROWSER_VALIDATOR_SOURCE,
} from "./generated/report-browser-contract.js";
import {
  escapeHtml,
  REPORT_LABELS,
  resolveReportLocale,
  type ReportLabels,
  type ReportLocale,
} from "./report-i18n.js";

export const REPORT_APP_URI = "ui://widget/inner-lens-report.html";

/** Version of the authoritative renderer pinned by compatibility manifest v4. */
export const REPORT_WIDGET_RENDERER_VERSION = 1;

/**
 * Self-contained renderer for payload-derived invariants. The validator tool
 * remains authoritative for current evidence/provenance, method activation,
 * and temporal availability against the prepared canonical context.
 */
export function renderReportAppHtml(): string {
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Inner Lens · Interpretation report</title>
<style>
:root{color-scheme:light dark;--bg:#f7f3eb;--panel:#fffdf8;--ink:#29251f;--muted:#70685e;--line:#d7cdbf;--accent:#72413c;--soft:#eee5d8;--badge:#e7ddd0}*{box-sizing:border-box}html,body,.app,#root,.app *{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:break-word}body{margin:0;overflow-x:hidden;background:var(--bg);color:var(--ink);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,sans-serif}.app{max-width:980px;margin:auto;padding:clamp(14px,3vw,28px)}.brand{font:700 20px Georgia,serif;margin-bottom:16px}.status{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:16px}.hero,.section{margin-bottom:18px}.hero{border-bottom:1px solid var(--line);padding-bottom:16px}h1{font:700 clamp(25px,5vw,40px) Georgia,serif;margin:0 0 8px}h2{font:700 21px Georgia,serif;margin:0 0 10px}h3{font-size:16px;margin:0 0 8px}.sub,.meta,.audit{color:var(--muted)}.meta-grid,.card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.meta,.card,.claim,.scenario,.action,.fact-group{border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px}.label{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}.badge{display:inline-block;border:1px solid var(--line);border-radius:999px;background:var(--badge);color:var(--ink);padding:3px 8px;margin:2px 5px 2px 0;font-size:12px}.badge.limit{border-style:dashed}.claim{margin:10px 0}.claim ul,.section ul{padding-left:20px}.expressions{display:grid;grid-template-columns:1fr 1fr;gap:10px}.audit{overflow-wrap:anywhere}details{border-top:1px solid var(--line);padding-top:8px;margin-top:8px}summary{cursor:pointer;font-weight:650}.facts{display:grid;gap:10px}.fact{padding:8px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.empty{color:var(--muted);font-style:italic}@media(max-width:680px){.meta-grid,.card-grid,.expressions{grid-template-columns:1fr}.app{padding:12px}}@media(prefers-color-scheme:dark){:root{--bg:#181613;--panel:#24201c;--ink:#f5eee4;--muted:#c2b7aa;--line:#50473c;--accent:#e7aaa2;--soft:#342d25;--badge:#3a3229}}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}.skip-link{position:absolute;left:8px;top:-48px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px 12px;z-index:10;transition:top .15s ease}.skip-link:focus{top:8px}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}
</style></head><body><a class="skip-link" href="#root">Đi tới nội dung báo cáo · Skip to report content</a><main class="app"><div class="brand">內 · Inner Lens</div><section id="root" aria-live="polite"><div class="status">Preparing report…</div></section></main>
<script>
(()=>{const equal=(left,right)=>{if(left===right)return true;if(!left||!right||typeof left!=='object'||typeof right!=='object'||Array.isArray(left)!==Array.isArray(right))return false;const leftKeys=Object.keys(left),rightKeys=Object.keys(right);return leftKeys.length===rightKeys.length&&leftKeys.every(key=>Object.prototype.hasOwnProperty.call(right,key)&&equal(left[key],right[key]))};const ucs2length=value=>Array.from(value).length;const require=id=>{if(id==='ajv/dist/runtime/equal')return{default:equal};if(id==='ajv/dist/runtime/ucs2length')return{default:ucs2length};throw new Error('Unsupported validator runtime.')};const module={exports:{}};${REPORT_BROWSER_VALIDATOR_SOURCE};const validateContract=module.exports;const sharedTargetPeriodValidator=${REPORT_BROWSER_TARGET_VALIDATOR_SOURCE};const root=document.getElementById('root');const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);const arr=Array.isArray;const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};const add=(p,c)=>{p.appendChild(c);return c};
const labels={vi:{title:'Báo cáo diễn giải đã xác thực',basis:'Cơ sở và giới hạn',structure:'Chẩn đoán cấu trúc',domains:'Phân tích lĩnh vực',timeline:'Dòng thời gian',scenarios:'Các kịch bản',actions:'Ba hành động phản tư',audit:'Chi tiết kiểm chứng',support:'Mức hỗ trợ',mechanism:'Cơ chế được báo cáo',favorable:'Biểu hiện thuận',adverse:'Biểu hiện nghịch',conditions:'Điều kiện kích hoạt',signals:'Tín hiệu quan sát',limits:'Giới hạn',facts:'Chỉ hiển thị dữ kiện đã tính',factGroups:'Nhóm dữ kiện chuẩn',repair:'Báo cáo cần được sửa một lần',repairNote:'Chưa có báo cáo hoặc dữ kiện thay thế để hiển thị.',unavailable:'Không khả dụng',calculation:'Phiên bản tính toán',school:'Trường phái',confidence:'Độ tin cậy đầu vào',system:'Hệ thống',subject:'Đương số',timeBasis:'Cơ sở thời gian',digest:'Mã kiểm chứng',schema:'Phiên bản báo cáo',request:'Loại yêu cầu',target:'Mục tiêu thời gian',language:'Ngôn ngữ',noTarget:'Không có mục tiêu thời gian'},en:{title:'Validated interpretation report',basis:'Basis and limitations',structure:'Structural diagnosis',domains:'Domain analysis',timeline:'Timeline',scenarios:'Scenarios',actions:'Three reflective actions',audit:'Audit details',support:'Support level',mechanism:'Reported mechanism',favorable:'Favorable expression',adverse:'Adverse expression',conditions:'Activation conditions',signals:'Observable signals',limits:'Limitations',facts:'Calculated facts only',factGroups:'Canonical fact groups',repair:'The report needs one repair',repairNote:'No report or fallback facts are available to display.',unavailable:'Unavailable',calculation:'Calculation version',school:'School',confidence:'Input confidence',system:'System',subject:'Subject',timeBasis:'Time basis',digest:'Audit digest',schema:'Report version',request:'Request type',target:'Time target',language:'Language',noTarget:'No time target'}};
function list(parent,values){if(!arr(values)||values.length===0){add(parent,el('p','empty','—'));return}const ul=add(parent,el('ul'));values.forEach(value=>add(ul,el('li','',value)))}
function meta(parent,label,value,L,unavailable){const card=add(parent,el('div','meta'));add(card,el('div','label',label));add(card,el('div',unavailable?'badge limit':'',unavailable?L.unavailable:value))}
function evidence(parent,refs,L,kind){if(!arr(refs))return;refs.forEach(ref=>{if(!obj(ref))return;const details=add(parent,el('details','audit'));details.dataset.evidenceId=String(ref.evidenceId);add(details,el('summary','',L.audit+' · '+kind+' · '+ref.evidenceId));const values=[['factPath',ref.factPath],['canonicalIds',arr(ref.canonicalIds)?ref.canonicalIds.join(', '):''],['methodCardId',ref.methodCardId],['claimRuleId',ref.claimRuleId],['temporalLayer',ref.temporalLayer],['provenanceRef',ref.provenanceRef]];values.forEach(([key,value])=>add(details,el('div','',key+': '+value)))})}
function materialSection(parent,title,key,blocks,L){const section=add(parent,el('section','section'));section.dataset.section=key;add(section,el('h2','',title));if(blocks.length===0)add(section,el('span','badge limit',L.unavailable));blocks.forEach(block=>{const card=add(section,el('article','claim'));card.dataset.claimId=String(block.claimId);const head=add(card,el('div'));add(head,el('span','badge',block.domain));add(head,el('span','badge',L.support+': '+block.supportLevel));add(card,el('h3','',block.centralFinding));add(card,el('div','label',L.mechanism));add(card,el('p','',block.mechanism));const expressions=add(card,el('div','expressions'));[[L.favorable,block.favorableExpression],[L.adverse,block.adverseExpression]].forEach(([name,value])=>{const item=add(expressions,el('div','card'));add(item,el('div','label',name));add(item,el('p','',value))});[[L.conditions,block.activationConditions],[L.signals,block.observableSignals],[L.limits,block.limitations]].forEach(([name,values])=>{add(card,el('div','label',name));list(card,values)});evidence(card,block.supportingEvidence,L,'support');evidence(card,block.counterEvidence,L,'counter')})}
function renderValidated(result){const report=result.validatedReport,language=report.readingContract.language,L=labels[language];document.documentElement.lang=language;const hero=add(root,el('header','hero'));add(hero,el('h1','',L.title));add(hero,el('p','sub',report.readingContract.domains.join(' · ')));const grid=add(hero,el('div','meta-grid'));meta(grid,L.schema,report.schemaVersion,L,false);meta(grid,L.system,report.system,L,false);meta(grid,L.calculation,report.calculationSchemaVersion,L,false);meta(grid,L.school,report.schoolProfileIds.join(', '),L,false);meta(grid,L.confidence,report.inputConfidence,L,false);meta(grid,L.request,report.readingContract.requestType,L,false);meta(grid,L.language,language,L,false);const target=report.readingContract.targetPeriod;meta(grid,L.target,target===null?L.noTarget:target.start+' – '+target.end+' · '+target.granularity,L,false);materialSection(root,L.structure,'structural-diagnosis',report.structuralDiagnosis,L);materialSection(root,L.domains,'domain-analysis',report.domainAnalysis,L);
const timeline=add(root,el('section','section'));timeline.dataset.section='timeline';add(timeline,el('h2','',L.timeline));if(report.timeline.length===0)add(timeline,el('span','badge limit',L.unavailable));report.timeline.forEach(item=>{const card=add(timeline,el('article','card'));add(card,el('h3','',item.window));add(card,el('span','badge',item.layer));add(card,el('span','badge',item.clarity));list(card,item.themes);list(card,item.conditions);add(card,el('p','audit','claimIds: '+item.evidenceClaimIds.join(', ')))});
const scenarios=add(root,el('section','section'));scenarios.dataset.section='scenarios';add(scenarios,el('h2','',L.scenarios));if(report.scenarios.length===0)add(scenarios,el('span','badge limit',L.unavailable));const scenarioGrid=add(scenarios,el('div','card-grid'));report.scenarios.forEach(item=>{const card=add(scenarioGrid,el('article','scenario'));add(card,el('h3','',item.branch));list(card,item.triggers);list(card,item.signals);add(card,el('p','',item.consequence));add(card,el('p','',item.mitigation));add(card,el('p','audit','claimIds: '+item.evidenceClaimIds.join(', ')))});
const actions=add(root,el('section','section'));actions.dataset.section='actions';add(actions,el('h2','',L.actions));const actionGrid=add(actions,el('div','card-grid'));if(report.recommendations.length===0)add(actions,el('span','badge limit',L.unavailable));report.recommendations.forEach(item=>{const card=add(actionGrid,el('article','action'));add(card,el('span','badge',item.kind));add(card,el('p','',item.text));add(card,el('p','audit','claimIds: '+item.evidenceClaimIds.join(', ')))});const limits=add(root,el('section','section'));limits.dataset.section='limitations';add(limits,el('h2','',L.basis));report.limitations.forEach(value=>add(limits,el('span','badge limit',value)));meta(limits,L.digest,result.calculationDigest,L,false)}
function renderFacts(result){const report=result.fallback,language=report.language,L=labels[language];document.documentElement.lang=language;const hero=add(root,el('header','hero'));add(hero,el('h1','',L.facts));add(hero,el('span','badge limit',L.limits));const grid=add(hero,el('div','meta-grid'));meta(grid,L.schema,report.schemaVersion,L,false);meta(grid,L.subject,report.subjectLabel,L,false);meta(grid,L.system,report.system,L,false);meta(grid,L.calculation,report.calculationSchemaVersion,L,false);meta(grid,L.school,report.schoolProfileId,L,false);meta(grid,L.confidence,report.inputConfidence,L,false);meta(grid,L.timeBasis,report.timeBasis,L,report.timeBasis===null);const facts=add(root,el('section','section facts'));facts.dataset.section='facts';add(facts,el('h2','',L.factGroups));report.canonicalFactGroups.forEach(group=>{const card=add(facts,el('article','fact-group'));add(card,el('h3','',group.temporalLayer));group.facts.forEach(fact=>{const item=add(card,el('div','fact'));add(item,el('div','',fact.factPath));add(item,el('div','audit','evidenceId: '+fact.evidenceId));add(item,el('div','audit','canonicalIds: '+fact.canonicalIds.join(', ')));add(item,el('div','audit','provenanceRef: '+fact.provenanceRef))})});const limits=add(root,el('section','section'));limits.dataset.section='limitations';add(limits,el('h2','',L.basis));report.validationLimitations.forEach(value=>add(limits,el('span','badge limit',value)));meta(limits,L.digest,result.calculationDigest,L,false)}
function unique(values){return new Set(values).size===values.length}
const systemContracts={liuyao:{schema:'omds.liuyao-reading.v1',schools:['liuyao.school.jingfang-zengshan.v1']},bazi:{schema:'omds.bazi-profile.v1',schools:['bazi.school.ziping-structure.v1','bazi.school.strength-balancing.v1','bazi.school.climate-adjustment.v1']},ziwei:{schema:'omds.ziwei-profile.v1',schools:['ziwei.school.zhongzhou.v1']}};const temporalLayers=['natal','long-cycle','annual','monthly','daily','casting-moment'];const canonicalId=/^(common|bazi|ziwei|liuyao)\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;const compatibleId=(id,system)=>canonicalId.test(id)&&(id.startsWith('common.')||id.startsWith(system+'.'));const occurrenceGroup=path=>{const matches=[...path.matchAll(/\\[(?:0|[1-9][0-9]*)\\]/g)],deepest=matches.at(-1);return !deepest||deepest.index===undefined?path:path.slice(0,deepest.index+deepest[0].length)};
function reportSemantics(result){const report=result.validatedReport,contract=systemContracts[report.system],target=report.readingContract.targetPeriod;if(!contract||report.calculationDigest!==result.calculationDigest||report.calculationSchemaVersion!==contract.schema)return false;if(target!==null&&(!sharedTargetPeriodValidator(target)||(report.system==='liuyao'?target.granularity!=='casting-moment':target.granularity==='casting-moment')))return false;if(report.domainAnalysis.some(block=>!report.readingContract.domains.includes(block.domain)))return false;const blocks=[...report.structuralDiagnosis,...report.domainAnalysis],claimIds=blocks.map(block=>block.claimId);if(!unique(claimIds))return false;const claimSet=new Set(claimIds),evidenceIds=[],occurrences=[],ruleOwners=new Map(),evidenceByClaim=new Map();for(const block of blocks){if(!compatibleId(block.claimRuleId,report.system))return false;const refs=[...block.supportingEvidence,...block.counterEvidence];if(refs.length===0)return false;evidenceByClaim.set(block.claimId,refs);const methods=refs.map(ref=>ref.methodCardId);if(new Set(methods).size>1)return false;for(const ref of refs){if(ref.claimRuleId!==block.claimRuleId||!compatibleId(ref.claimRuleId,report.system)||!compatibleId(ref.methodCardId,report.system)||!unique(ref.canonicalIds)||ref.canonicalIds.some(id=>!compatibleId(id,report.system)))return false;evidenceIds.push(ref.evidenceId);occurrences.push(JSON.stringify([ref.methodCardId,ref.temporalLayer,occurrenceGroup(ref.factPath)]));const owner=ruleOwners.get(ref.claimRuleId);if(owner!==undefined&&owner!==ref.methodCardId)return false;ruleOwners.set(ref.claimRuleId,ref.methodCardId)}}if(!unique(evidenceIds)||!unique(occurrences))return false;const linked=[...report.timeline,...report.scenarios,...report.recommendations];if(linked.some(item=>item.evidenceClaimIds.some(id=>!claimSet.has(id))))return false;for(const item of report.timeline){const refs=item.evidenceClaimIds.flatMap(id=>evidenceByClaim.get(id)||[]),layers=refs.map(ref=>ref.temporalLayer);if(layers.length===0||layers.some(layer=>layer!==item.layer))return false}if(report.scenarios.length!==0){const branches=report.scenarios.map(item=>item.branch);if(branches.length!==3||!unique(branches)||!['favorable','base','adverse'].every(branch=>branches.includes(branch)))return false}return true}
function fallbackSemantics(result){const fallback=result.fallback,contract=systemContracts[fallback.system];if(!contract||fallback.calculationSchemaVersion!==contract.schema||!contract.schools.includes(fallback.schoolProfileId)||fallback.calculationDigest!==result.calculationDigest)return false;const groups=fallback.canonicalFactGroups,layers=groups.map(group=>group.temporalLayer),layerIndexes=layers.map(layer=>temporalLayers.indexOf(layer));if(groups.length===0||!unique(layers)||layerIndexes.some((index,i)=>index<0||(i>0&&index<=layerIndexes[i-1]))||layers.some(layer=>fallback.system==='liuyao'?!['natal','casting-moment'].includes(layer):layer==='casting-moment'))return false;const evidenceIds=[],factPaths=[];for(const group of groups){for(let index=0;index<group.facts.length;index+=1){const fact=group.facts[index],previous=group.facts[index-1];if(!unique(fact.canonicalIds)||fact.canonicalIds.some(id=>!compatibleId(id,fallback.system)))return false;if(previous&&(previous.factPath.localeCompare(fact.factPath)>0||(previous.factPath===fact.factPath&&previous.evidenceId.localeCompare(fact.evidenceId)>=0)))return false;evidenceIds.push(fact.evidenceId);factPaths.push(fact.factPath)}}if(!unique(evidenceIds)||!unique(factPaths))return false;const limitations=fallback.timeBasis===null?['INTERPRETATION_REPORT_INVALID','TIME_BASIS_NOT_CANONICAL']:['INTERPRETATION_REPORT_INVALID'];return limitations.length===fallback.validationLimitations.length&&limitations.every((value,index)=>fallback.validationLimitations[index]===value)}
function authoritative(result){try{if(validateContract(result)!==true)return false;if(result.nextAction==='render-validated')return reportSemantics(result);if(result.nextAction==='render-facts-only')return fallbackSemantics(result);return result.nextAction==='repair-once'}catch{return false}}
function render(payload){root.replaceChildren();const wrapped=obj(payload)&&own(payload,'structuredContent');const result=wrapped&&Object.keys(payload).length===1?payload.structuredContent:payload;if(!obj(result)||!authoritative(result)){add(root,el('div','status','Report unavailable.'));return}if(result.nextAction==='render-validated'){renderValidated(result);return}if(result.nextAction==='render-facts-only'){renderFacts(result);return}const card=add(root,el('article','status'));card.dataset.state='repair';add(card,el('h1','','Báo cáo cần được sửa một lần · The report needs one repair'));add(card,el('p','sub','Chưa có báo cáo hoặc dữ kiện thay thế để hiển thị. · No report or fallback facts are available to display.'))}
render(window.openai&&window.openai.toolOutput);window.addEventListener('openai:set_globals',event=>{const globals=event.detail&&event.detail.globals;render(globals&&own(globals,'toolOutput')?globals.toolOutput:null)})})();
</script></body></html>`;
}

// ---------------------------------------------------------------------------
// renderInterpretationReport: the authoritative, dependency-free, pure HTML
// renderer for a single already-validated interpretation output. It never
// depends on zod/contracts modules (kept out of `report-app.ts`'s import
// graph on purpose, so `renderReportAppHtml()`'s bundled widget payload above
// is completely unaffected) and it never reads any field of `output` other
// than `nextAction`, `calculationDigest`, `validatedReport`, or `fallback` --
// a rejected candidate report is never part of that set, so it can never
// reach the returned markup even if a caller's payload carries one.
// ---------------------------------------------------------------------------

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

function metaRow(label: string, value: unknown): string {
  return `<div class="r-meta"><div class="r-meta-label">${escapeHtml(label)}</div><div class="r-meta-value">${escapeHtml(value)}</div></div>`;
}

function textList(values: readonly string[]): string {
  if (values.length === 0) return `<p class="r-empty">—</p>`;
  return `<ul>${values.map((value) => `<li>${escapeHtml(value)}</li>`).join("")}</ul>`;
}

function badgeList(values: readonly string[], className = "r-badge"): string {
  return values.map((value) => `<span class="${className}">${escapeHtml(value)}</span>`).join("");
}

function evidenceGroup(
  refs: unknown,
  roleLabel: string,
  idPrefix: string,
): string {
  if (!Array.isArray(refs) || refs.length === 0) return "";
  return refs.map((ref, index) => {
    if (!isRecord(ref)) return "";
    const evidenceId = String(ref.evidenceId ?? `evidence-${index}`);
    const panelId = `${idPrefix}-${idAttr(evidenceId, index)}`;
    const rows: Array<[string, unknown]> = [
      ["factPath", ref.factPath],
      ["canonicalIds", Array.isArray(ref.canonicalIds) ? ref.canonicalIds.map((id) => String(id)).join(", ") : ""],
      ["methodCardId", ref.methodCardId],
      ["claimRuleId", ref.claimRuleId],
      ["temporalLayer", ref.temporalLayer],
      ["provenanceRef", ref.provenanceRef],
    ];
    return `<div class="r-evidence" data-evidence-ref="${escapeHtml(evidenceId)}">` +
      `<button type="button" class="r-evidence-toggle" aria-expanded="false" aria-controls="${escapeHtml(panelId)}">` +
      `${escapeHtml(roleLabel)} · ${escapeHtml(evidenceId)}</button>` +
      `<div id="${escapeHtml(panelId)}" class="r-evidence-panel" hidden>` +
      rows.map(([key, value]) => `<div>${escapeHtml(key)}: ${escapeHtml(value)}</div>`).join("") +
      `</div></div>`;
  }).join("");
}

function materialBlock(block: unknown, index: number, L: ReportLabels): string {
  if (!isRecord(block)) return "";
  const claimId = String(block.claimId ?? `claim-${index}`);
  return `<article class="r-claim" data-claim-id="${escapeHtml(claimId)}">` +
    `<div class="r-claim-head">${badgeList([String(block.domain ?? "")])}${badgeList([`${L.support}: ${String(block.supportLevel ?? "")}`])}</div>` +
    `<h3>${escapeHtml(block.centralFinding)}</h3>` +
    `<div class="r-label">${escapeHtml(L.mechanism)}</div><p>${escapeHtml(block.mechanism)}</p>` +
    `<div class="r-expressions">` +
    `<div><div class="r-label">${escapeHtml(L.favorable)}</div><p>${escapeHtml(block.favorableExpression)}</p></div>` +
    `<div><div class="r-label">${escapeHtml(L.adverse)}</div><p>${escapeHtml(block.adverseExpression)}</p></div>` +
    `</div>` +
    `<div class="r-label">${escapeHtml(L.conditions)}</div>${textList(stringArray(block.activationConditions))}` +
    `<div class="r-label">${escapeHtml(L.signals)}</div>${textList(stringArray(block.observableSignals))}` +
    `<div class="r-label">${escapeHtml(L.limits)}</div>${textList(stringArray(block.limitations))}` +
    evidenceGroup(block.supportingEvidence, L.supportingEvidence, `${claimId}-support`) +
    evidenceGroup(block.counterEvidence, L.counterEvidence, `${claimId}-counter`) +
    `</article>`;
}

function materialSection(title: string, sectionKey: string, blocks: unknown, L: ReportLabels): string {
  const list = Array.isArray(blocks) ? blocks : [];
  const body = list.length === 0
    ? `<span class="r-badge r-badge-limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((block, index) => materialBlock(block, index, L)).join("");
  return `<section class="r-section" data-section="${escapeHtml(sectionKey)}"><h2>${escapeHtml(title)}</h2>${body}</section>`;
}

function readingContractHeader(report: UnknownRecord, L: ReportLabels): string {
  const readingContract = isRecord(report.readingContract) ? report.readingContract : {};
  const domains = stringArray(readingContract.domains);
  const target = readingContract.targetPeriod;
  const targetText = isRecord(target)
    ? `${String(target.start ?? "")} – ${String(target.end ?? "")} · ${String(target.granularity ?? "")}`
    : L.noTarget;
  return `<header class="r-hero"><h1>${escapeHtml(L.title)}</h1>` +
    `<p class="r-sub">${escapeHtml(domains.join(" · "))}</p>` +
    `<div class="r-meta-grid">` +
    metaRow(L.schema, report.schemaVersion) +
    metaRow(L.system, report.system) +
    metaRow(L.calculation, report.calculationSchemaVersion) +
    metaRow(L.school, Array.isArray(report.schoolProfileIds) ? report.schoolProfileIds.join(", ") : "") +
    metaRow(L.confidence, report.inputConfidence) +
    metaRow(L.request, readingContract.requestType) +
    metaRow(L.language, readingContract.language) +
    metaRow(L.target, targetText) +
    `</div></header>`;
}

function timelineSection(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="r-badge r-badge-limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="r-card">` +
        `<h3>${escapeHtml(item.window)}</h3>` +
        badgeList([String(item.layer ?? ""), String(item.clarity ?? "")]) +
        textList(stringArray(item.themes)) +
        textList(stringArray(item.conditions)) +
        `<p class="r-audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("");
  return `<section class="r-section" data-section="timeline"><h2>${escapeHtml(L.timeline)}</h2>${body}</section>`;
}

function scenariosSection(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="r-badge r-badge-limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="r-card">` +
        `<h3>${escapeHtml(item.branch)}</h3>` +
        textList(stringArray(item.triggers)) +
        textList(stringArray(item.signals)) +
        `<p>${escapeHtml(item.consequence)}</p><p>${escapeHtml(item.mitigation)}</p>` +
        `<p class="r-audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("");
  return `<section class="r-section" data-section="scenarios"><h2>${escapeHtml(L.scenarios)}</h2>${body}</section>`;
}

function actionsSection(entries: unknown, L: ReportLabels): string {
  const list = Array.isArray(entries) ? entries : [];
  const body = list.length === 0
    ? `<span class="r-badge r-badge-limit">${escapeHtml(L.unavailableValue)}</span>`
    : list.map((item) => {
      if (!isRecord(item)) return "";
      return `<article class="r-action">` +
        badgeList([String(item.kind ?? "")]) +
        `<p>${escapeHtml(item.text)}</p>` +
        `<p class="r-audit">${escapeHtml(L.claimIds)}: ${escapeHtml(stringArray(item.evidenceClaimIds).join(", "))}</p>` +
        `</article>`;
    }).join("");
  return `<section class="r-section" data-section="actions"><h2>${escapeHtml(L.actions)}</h2>${body}</section>`;
}

function limitationsSection(values: unknown, digest: unknown, L: ReportLabels): string {
  return `<section class="r-section" data-section="limitations"><h2>${escapeHtml(L.limitations)}</h2>` +
    badgeList(stringArray(values), "r-badge r-badge-limit") +
    metaRow(L.digest, digest) +
    `</section>`;
}

function renderValidatedBody(report: UnknownRecord, digest: unknown, L: ReportLabels): string {
  return readingContractHeader(report, L) +
    materialSection(L.structuralDiagnosis, "structural-diagnosis", report.structuralDiagnosis, L) +
    materialSection(L.domainAnalysis, "domain-analysis", report.domainAnalysis, L) +
    timelineSection(report.timeline, L) +
    scenariosSection(report.scenarios, L) +
    actionsSection(report.recommendations, L) +
    limitationsSection(report.limitations, digest, L);
}

function renderFactsOnlyBody(fallback: UnknownRecord, digest: unknown, L: ReportLabels): string {
  const groups = Array.isArray(fallback.canonicalFactGroups) ? fallback.canonicalFactGroups : [];
  const factsBody = groups.map((group) => {
    if (!isRecord(group)) return "";
    const facts = Array.isArray(group.facts) ? group.facts : [];
    return `<article class="r-fact-group"><h3>${escapeHtml(group.temporalLayer)}</h3>` +
      facts.map((fact) => {
        if (!isRecord(fact)) return "";
        const evidenceId = String(fact.evidenceId ?? "");
        return `<div class="r-fact" data-evidence-ref="${escapeHtml(evidenceId)}">` +
          `<div>${escapeHtml(fact.factPath)}</div>` +
          `<div class="r-audit">evidenceId: ${escapeHtml(evidenceId)}</div>` +
          `<div class="r-audit">canonicalIds: ${escapeHtml(Array.isArray(fact.canonicalIds) ? fact.canonicalIds.join(", ") : "")}</div>` +
          `<div class="r-audit">provenanceRef: ${escapeHtml(fact.provenanceRef)}</div>` +
          `</div>`;
      }).join("") +
      `</article>`;
  }).join("");
  return `<header class="r-hero"><h1>${escapeHtml(L.factsOnlyTitle)}</h1>` +
    `<span class="r-badge r-badge-limit">${escapeHtml(L.statusFactsOnly)}</span>` +
    `<div class="r-meta-grid">` +
    metaRow(L.schema, fallback.schemaVersion) +
    metaRow(L.subject, fallback.subjectLabel) +
    metaRow(L.system, fallback.system) +
    metaRow(L.calculation, fallback.calculationSchemaVersion) +
    metaRow(L.school, fallback.schoolProfileId) +
    metaRow(L.confidence, fallback.inputConfidence) +
    metaRow(L.timeBasis, fallback.timeBasis === null || fallback.timeBasis === undefined ? L.unavailableValue : fallback.timeBasis) +
    `</div></header>` +
    `<section class="r-section" data-section="facts"><h2>${escapeHtml(L.factGroups)}</h2>${factsBody}</section>` +
    limitationsSection(fallback.validationLimitations, digest, L);
}

const REPORT_DOCUMENT_STYLE = `:root{color-scheme:light dark;--r-bg:#f7f3eb;--r-panel:#fffdf8;--r-ink:#29251f;--r-muted:#70685e;--r-line:#d7cdbf;--r-accent:#72413c;--r-badge:#e7ddd0}*{box-sizing:border-box}html,body,main,main *{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:break-word}body{margin:0;background:var(--r-bg);color:var(--r-ink);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,sans-serif}main{max-width:960px;margin:auto;padding:clamp(14px,3vw,28px)}.r-hero{border-bottom:1px solid var(--r-line);margin-bottom:18px;padding-bottom:16px}h1{font-size:clamp(24px,5vw,36px);margin:0 0 8px}h2{font-size:21px;margin:0 0 10px}h3{font-size:16px;margin:0 0 8px}.r-sub{color:var(--r-muted)}.r-meta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}.r-meta,.r-claim,.r-card,.r-action,.r-fact-group{border:1px solid var(--r-line);border-radius:12px;background:var(--r-panel);padding:12px}.r-meta-label,.r-label{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--r-muted)}.r-badge{display:inline-block;border:1px solid var(--r-line);border-radius:999px;background:var(--r-badge);padding:3px 8px;margin:2px 5px 2px 0;font-size:12px}.r-badge-limit{border-style:dashed}.r-section{margin-bottom:18px}.r-claim{margin:10px 0}.r-expressions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}.r-evidence{border-top:1px solid var(--r-line);margin-top:8px;padding-top:8px}.r-evidence-toggle{font:inherit;cursor:pointer;background:var(--r-panel);border:1px solid var(--r-line);border-radius:8px;padding:6px 10px}.r-evidence-panel{margin-top:6px;color:var(--r-muted);overflow-wrap:anywhere}.r-empty{color:var(--r-muted);font-style:italic}.r-audit{color:var(--r-muted);overflow-wrap:anywhere}.skip-link{position:absolute;left:8px;top:-48px;background:var(--r-panel);color:var(--r-ink);border:1px solid var(--r-line);border-radius:8px;padding:8px 12px;z-index:10}.skip-link:focus{top:8px}:focus-visible{outline:3px solid var(--r-accent);outline-offset:2px}@media(max-width:680px){.r-meta-grid,.r-expressions{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}@media(prefers-color-scheme:dark){:root{--r-bg:#181613;--r-panel:#24201c;--r-ink:#f5eee4;--r-muted:#c2b7aa;--r-line:#50473c;--r-accent:#e7aaa2;--r-badge:#3a3229}}`;

const REPORT_DOCUMENT_SCRIPT = `document.querySelectorAll('.r-evidence-toggle').forEach(function(btn){btn.addEventListener('click',function(){var expanded=btn.getAttribute('aria-expanded')==='true';btn.setAttribute('aria-expanded',String(!expanded));var panel=document.getElementById(btn.getAttribute('aria-controls'));if(panel)panel.hidden=expanded;});});`;

/**
 * Renders one already-validated interpretation output (a validated report,
 * a facts-only fallback, an unrepaired candidate, or an unavailable/invalid
 * payload) as a complete, self-contained, accessible HTML document.
 *
 * `locale` controls UI chrome only -- canonical IDs, source locators, and
 * user-supplied names (e.g. `subjectLabel`) are always emitted exactly as
 * given, HTML-escaped but never translated or reworded. The function reads
 * only `nextAction`, `calculationDigest`, `validatedReport`, and `fallback`
 * from `output`: a rejected candidate report is never part of that set, so
 * it can never reach the returned markup even if a caller's payload
 * (mistakenly or maliciously) carries one under another key.
 */
export function renderInterpretationReport(output: unknown, locale: ReportLocale | string): string {
  const L = REPORT_LABELS[resolveReportLocale(locale)];
  const chromeLang = resolveReportLocale(locale);
  const record = isRecord(output) ? output : {};
  const digest = record.calculationDigest;
  const nextAction = record.nextAction;

  let bodyHtml: string;
  if (nextAction === "render-validated" && isRecord(record.validatedReport)) {
    bodyHtml = `<div class="r-status">${escapeHtml(L.status)}: ${escapeHtml(L.statusValidated)}</div>` +
      renderValidatedBody(record.validatedReport, digest, L);
  } else if (nextAction === "render-facts-only" && isRecord(record.fallback)) {
    bodyHtml = renderFactsOnlyBody(record.fallback, digest, L);
  } else if (nextAction === "repair-once") {
    bodyHtml = `<div class="r-status" data-state="repair"><h1>${escapeHtml(L.repairTitle)}</h1><p>${escapeHtml(L.repairNote)}</p></div>`;
  } else {
    bodyHtml = `<div class="r-status" data-state="unavailable"><h1>${escapeHtml(L.unavailableTitle)}</h1><p>${escapeHtml(L.unavailableNote)}</p></div>`;
  }

  return `<!doctype html>
<html lang="${escapeHtml(chromeLang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(L.documentTitle)}</title>
<style>${REPORT_DOCUMENT_STYLE}</style></head>
<body><a class="skip-link" href="#r-root">${escapeHtml(L.skipLink)}</a>
<main id="r-root"><div class="r-brand">${escapeHtml(L.brand)}</div>${bodyHtml}</main>
<script>${REPORT_DOCUMENT_SCRIPT}</script>
</body></html>`;
}
