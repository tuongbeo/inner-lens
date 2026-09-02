# Cross-method synthesis contract

This procedure compares completed reports; it does not calculate, repair, or reinterpret their underlying systems. Do not call calculation tools. Accept exactly two or three source reports.

## Source-report gate

Every source must:

- declare `inner-lens.interpretation-report.v1`;
- have `system` equal to `liuyao`, `bazi`, or `ziwei`; determine source identity from this field, require every source system to be distinct, and reject recursively supplied cross-method reports;
- be valid under the shared closed report schema;
- preserve its calculation schema version, declared school profiles, reading contract, and A-D input confidence;
- retain traceable fact paths, canonical IDs, method-card IDs, temporal layers, counter-evidence, and limitations for every material finding;
- refer to the same input identity when identity is relevant, with any civil-time, apparent-solar-time, calendar-conversion, casting-time, or timezone difference explicitly resolved.

Reject the source set rather than silently filling missing fields, recasting, recalculating, translating one school's facts into another school's IDs, or supplying remembered meanings.

## Comparability gate

Build an alignment table from actual source-report fields before synthesis. A row contains the question or request type, domain, time horizon and temporal layer, input identity and time-basis assumptions, `centralFinding`, activation conditions, evidence chain, counter-evidence, recommendation kind and text, and limitations. Do not attach an external proposition, stance, aspect, source ID, or desired label.

Compare only rows that answer the same bounded question and share a domain and compatible time window. A null horizon does not match a bounded future horizon merely because both reports are natal. A casting-moment claim does not become a natal or annual claim. Alignment fails when:

- questions, request types, domains, horizons, or temporal layers are materially different;
- input identity or time-basis assumptions conflict or remain unresolved;
- a material finding lacks traceable evidence or its school/method provenance;
- comparison would require a new chart fact, method conclusion, or unstated bridge between traditions.

Do not compare by word or domain-label similarity alone. Renaming domains cannot align different bounded propositions.

## Dependency disclosure

Different traditions are not statistical trials. Record shared birth data, civil or solar time assumptions, timezone, calendar conversion, casting context, user framing, and derived temporal inputs as dependency links. Shared inputs can cause correlated observations. A two-of-three agreement has no special epistemic weight.

Do not assign votes, rankings, weights, numeric confidence, outcome likelihoods, or composite estimates. Qualitative `supportLevel` describes the bounded traceability of the synthesis block, not real-world certainty.

## Relationship labels for comparable rows

Derive exactly one label from the actual content, conditions, and actions of each aligned row. Identical source-report JSON must always yield the same label, and changing a source finding or action must be reflected in classification:

- `convergence`: source claims are conditional, materially compatible statements about the same domain and window. Retain every source evidence chain. This label does not establish independence or certainty.
- `complementarity`: sources address different compatible aspects or actions within the aligned domain and window. This is added coverage, not confirmation.
- `conflict`: claims, assumptions, windows, or proposed actions are materially incompatible. An action conflict requires the same explicit bounded workflow or user action, the same activation condition and referent, an aligned domain and window, and genuinely opposed source-owned recommendations. Matching generic verbs applied to different evidence or referents is not conflict. Keep each source evidence chain and counter-evidence visible, state the conflict, retain separate branches, and do not select a winner.
Do not infer one label from how many systems appear to agree. Preserve disagreements and minority positions verbatim enough to keep their conditions and limits intact.

## Failed alignment boundary

Failed alignment is not a relationship label. Record `not-comparable` in a top-level limitation that names the failed question, domain, window, input-basis, or evidence gate. Emit no relationship block for that row. This is a completed boundary result, not missing work to be guessed.

## Build the cross-method report

Produce the shared report schema with these rules:

- Set `schemaVersion` to `inner-lens.interpretation-report.v1` and `system: cross-method`.
- Set `calculationSchemaVersion` to `sources: ` followed by the distinct source calculation schema versions in lexical order, joined with ` | `. This is a textual provenance summary, not a new calculator schema.
- Set `schoolProfileIds` to the de-duplicated lexical union of every source school profile ID. Never mint a synthetic cross-method school or method ID.
- Set `inputConfidence` to the weakest source grade in the order A, B, C, D; do not improve it during synthesis.
- Set `readingContract.requestType` to `cross-method`. For comparable rows, include only common aligned domains and use the shared exact time horizon, or null only when all aligned sources use null. When the entire request is `not-comparable`, retain the lexical union of source domains. If horizons differ, emit exactly `not-comparable: source horizons differ: ` followed by lexical-system entries in `system=value` form joined by ` | `; render null as `null`.
- Preserve every source limitation as a report limitation, tagged with its source system if needed for identity. Add explicit dependency and comparability limitations.

For each comparable row, put its one derived relationship label at the start of `centralFinding`, such as `convergence:`. Do not mix or repeat labels in a block. Describe only the relationship between source claims and their conditions. Copy every used source `evidenceRef` unchanged into `supportingEvidence` or `counterEvidence`; preserve each per-source chain and exact occurrence count so substituting a duplicate cannot hide a dropped occurrence. Do not change a fact path, canonical IDs, method-card ID, or temporal layer. A cross-method block cannot introduce a chart fact, canonical ID, method-card ID, school, meaning, or conclusion absent from its sources.

For `convergence`, retain all compatible source chains in supporting evidence and disclose dependency overlap in limitations. For `complementarity`, retain each source-report aspect and chain and say explicitly that the label is not confirmation. For `conflict`, retain the opposed chain in counter-evidence, describe only the conflict already present in source claims or actions, add the unresolved disagreement to limitations, and keep incompatible source actions in separate scenario branches. Never invent a conclusion merely to create conflict.

For `not-comparable`, emit no relationship block. Preserve the source blocks and their evidence unchanged as source-identifiable preservation blocks, retain the source-domain union and horizon summary, and explain the exact failed gate in top-level limitations. A preserved source block is not a cross-method relationship claim.

Recommendations can be combined only when a user could perform all source actions together. Copy every source action's kind and text exactly, and retain its conditions and safety boundary; do not paraphrase, broaden, strengthen, or substitute an action. Otherwise leave the block recommendations empty and use one source-identifiable conditional scenario branch per opposed action. Each branch retains the source system, school, method evidence, exact action, condition, and safety boundary. Never turn an omitted recommendation into an endorsement.

Before returning, validate against the closed report schema and verify:

1. every output school is from a source report and every source school is retained;
2. every output evidence reference exactly occurs in a source report;
3. every material source disagreement and limitation remains visible;
4. each compared row has one relationship label and passed the alignment gate;
5. recursively, no recursion, vote or majority language, two-of-three, three-of-three, or all-three-agree claim, ranking, weighting, score or scoring, probability, likelihood, percentage, invented identifier, or merged incompatible action appears. Preserve an already-reviewed source limitation that explicitly negates scoring, but never turn it into an estimate.
