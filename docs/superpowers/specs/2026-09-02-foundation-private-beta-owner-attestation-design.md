# Inner Lens Foundation Private Beta and Private Owner Attestation Design

**Date:** 2026-09-02

**Status:** Approved design; implementation plans written.

**Supersedes:** The no-intermediate-release rule and per-card domain-owner review requirement in `2026-09-01-inner-lens-full-upgrade-design.md`. All other architecture and safety boundaries remain in force.

## Purpose

Release the completed shared interpretation foundation and runtime validation pipeline before domain-rich methods are activated, then replace the external per-card owner-review blocker with revision-pinned private repository-owner attestations. The release remains one stateless Worker and one four-Skill Plugin; it adds no microservice, server-side LLM, corpus, vector database, persistence, or statistical evaluation corpus.

## Decisions

1. Publish version `0.3.0` as a **Foundation Private Beta**, not as the full interpretation upgrade.
2. The Foundation Private Beta must expose deterministic Liuyao, Bazi, and Ziwei calculation plus the report-v2 preparation, validation, one-repair, and facts-only fallback flow.
3. Every production method and every system-specific temporal schema remains `unavailable` in this release.
4. The Worker, Plugin, four Skills, schemas, widgets, and compatibility manifest ship as one pinned bundle.
5. Release acceptance requires a selected Inner Lens App in a new ChatGPT conversation to return a real tool result for each of Liuyao, Bazi, and Ziwei. Endpoint health and `tools/list` are insufficient.
6. The private owner attestations apply to all information inside the exact pinned revisions of Yaomancy, YiGram, Johnson, Jinchenma, and Linden.
7. Attestations do not extend to Inner Lens normalization, canonical IDs, method cards, ChatGPT reports, downstream repositories, or future upstream revisions.
8. Private correspondence is never committed. The repository stores only non-sensitive attestation metadata; the project owner is the evidence custodian.
9. An attested methodology source can become `method-authority`, but a method card activates only after an independent Inner Lens normalization-and-safety review.
10. Calculation code and temporal capability still require deterministic tests and an independent oracle. Owner attestation does not replace calculation verification.
11. No new production calculation engine is required for the Foundation Private Beta or authority migration. Additional engines may be used only as development/CI oracles when a later temporal capability lacks independent verification.

## Release boundary

The Foundation Private Beta is intentionally useful but narrow:

```text
confirmed input
  -> deterministic canonical calculation
  -> exact-current-result preparation
  -> unavailable method/temporal plan
  -> limitations-only report candidate
  -> deterministic validation
  -> authoritative limitations-only or facts-only widget
```

The release improves input integrity, stale-context resistance, schema compatibility, evidence binding, report validation, fallback behavior, and real Plugin integration. It does not advertise personality, career, wealth, relationship, health, event, or timing interpretation.

## Release metadata

The compatibility manifest gains a top-level release channel:

```ts
type ReleaseChannel = "foundation-private-beta" | "full-interpretation";

interface FoundationReleasePolicyV1 {
  channel: "foundation-private-beta";
  interpretationAvailability: "limitations-only";
  requiredSystems: readonly ["liuyao", "bazi", "ziwei"];
  requireAllMethodsUnavailable: true;
  requireAllTemporalSchemasUnavailable: true;
}
```

Version `0.3.0` is accepted only when the checked-in compatibility manifest and generated artifact both encode this policy. Later full interpretation releases change the channel and must satisfy Plan 5 instead of weakening this policy.

## Private attestation model

The public metadata record is deliberately non-identifying:

```ts
interface PrivateOwnerAttestationV1 {
  attestationId: string;
  sourceId: string;
  revision: string;
  attestorRole: "repository-owner";
  visibility: "private";
  evidenceCustodian: "project-owner";
  scope: "entire-repository";
  assertion: "repository-content-owner-confirmed";
  excludes: readonly [
    "external-derivative-content",
    "inner-lens-normalization",
    "chatgpt-generated-interpretation",
    "future-unpinned-revisions"
  ];
  acceptedOn: "2026-09-02";
}
```

The record contains no owner name, account handle, message text, screenshot, email address, chat identifier, or private evidence path. An attestation is invalid if its `revision` differs from the source register. A new upstream revision starts unattested.

## Activation authority

Method activation uses two independent gates:

1. **Source authority gate:** every claim-rule source is a revision-pinned `method-authority` with a valid private owner-attestation record.
2. **Normalization and safety gate:** a reviewer independent of the source owner approves the exact Inner Lens method-card revision, prerequisites, counterchecks, school isolation, allowed claim types, and prohibited conclusions.

The earlier `domain-owner` review on every card is removed. The replacement does not claim that the owner approved Inner Lens output; it claims only that the pinned repository content is owner-confirmed.

## Source-specific scope

| Source | Attested repository scope | Runtime role after migration |
| --- | --- | --- |
| Yaomancy | Entire pinned repository | Calculation oracle; separately registered method-authority scope where cited |
| YiGram | Entire pinned repository | Static tables; not an interpretation authority unless a method card cites a rule explicitly in its scoped authority record |
| Johnson | Entire pinned repository | Liuyao method authority after normalization |
| Jinchenma | Entire pinned repository | Bazi method authority after profile isolation and normalization |
| Linden | Entire pinned repository | Zhongzhou method authority after auxiliary-school quarantine |

Bopo remains a differential calculation oracle. Its correctness is established by executable comparison, not by methodology attestation.

## Privacy and audit behavior

- The committed register states that private evidence exists and identifies its custodian, but never stores the evidence.
- CI rejects identity fields, free-form message fields, filesystem paths, URLs to private conversations, or attachment fields in attestation records.
- Reports may say `private source attestation on file`; they must not imply public verification or owner approval of an Inner Lens conclusion.
- A reviewer can audit repository metadata and conformance without access to the private correspondence. Only a dispute about whether the attestation exists requires the project owner to inspect the private evidence.

## Updated implementation order

1. Cut a clean Foundation Private Beta candidate from the completed Plan 2 boundary.
2. Add the explicit foundation release policy, Plugin App mapping, conformance tests, preview, production deployment, selected-App proof, and rollback record.
3. Add the private-attestation schema and metadata register without activating methods.
4. Migrate Johnson, Jinchenma, and Linden to scoped method-authority records; retain calculation/static/oracle roles as separate records.
5. Update Plan 3 and Plan 4 Task 1 to consume attestation records and require one independent normalization-and-safety review.
6. Execute Plan 3 and Plan 4; activate only cards with complete canonical facts and review gates.
7. Execute Plan 5 as the first **Full Interpretation** release.

## Acceptance criteria

### Foundation Private Beta

- Version `0.3.0` and `foundation-private-beta` are pinned across Worker, Plugin, compatibility source, and generated manifest.
- All three calculators remain active; all method and temporal records remain unavailable.
- `.app.json` maps `inner-lens` to `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004` and the production MCP URL remains `https://inner.lens.io.vn/mcp`.
- The complete repository gate passes from a clean install.
- The exact preview version passes health, MCP initialize, tools/list, and three real selected-App calls.
- Production is promoted only after separate authorization and records an exact rollback version.

### Owner-attestation migration

- Exactly five non-sensitive private-attestation records match the five pinned source revisions.
- No private message content or owner identity enters git history or generated artifacts.
- A future revision cannot inherit an old attestation.
- An active claim rule cannot use a merely proposed, unattested, cross-system, cross-school, or mismatched-revision authority.
- Owner attestation alone cannot activate a method card or temporal layer.
