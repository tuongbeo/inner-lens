/**
 * Current Worker release version, pinned by the generated compatibility manifest.
 *
 * 1.0.0: the first `full-interpretation` release. `0.3.0` was Foundation Private Beta, where
 * every method card was deliberately `unavailable` and the release existed only to exercise the
 * calculation/report/runtime plumbing. This release flips the first batch of reviewed,
 * claim-rule-backed method cards to `active` across all three required systems (Liuyao, Bazi,
 * Ziwei) -- report v2 and the runtime interpretation pipeline both become genuinely load-bearing
 * breaking contracts for the first time, not just structurally present. No prior release was ever
 * tagged (`git tag -l` is empty), so there is no literal prior tag to increment from; standard
 * semver pre-1.0 convention would treat this as a MINOR bump (0.4.0), but 1.0.0 is chosen instead
 * because this is the product's first release that does what it exists to do -- produce real
 * interpretive content for real users -- rather than another pre-release milestone.
 *
 * 1.1.0: career attribution (MINOR, additive). Adds the attribution catalog pipeline, the runtime
 * `validateAttributionClaims` gate, the optional `attributionId` evidence field and two reviewed
 * `partial` Bazi records. No `agree` record exists, so no attribution can surface yet; see
 * docs/research/career-attribution-acceptance.md.
 *
 * 1.2.0: career attribution, single-source tier (MINOR, additive; the contract digests of
 * `interpretation-context-schema` and `prepare-interpretation-output` changed). Adds the `single-source`
 * concordance, the any-of Ten God subject with `yang-blade`, `ten-god-present` and `ten-god-absent`
 * requirements, reviewed text and sources carried in attribution matches, and a labelled single-source
 * display in the report body. The shipped attribution registry is empty: the only record that reached
 * the registry (the 煞印相聚 co-presence record) went back to staging before this release because the pinned
 * page also carries the 殺印相生 reading of the same poem. See
 * docs/research/career-attribution-copresence-result-2026-10.md.
 *
 * 1.3.0: career attribution, layered display (MINOR, additive; the contract digests of
 * `interpretation-context-schema`, `prepare-interpretation-output` and `validate-interpretation-output`
 * changed; the report v2 schema is unchanged). Adds the short and detail attribution layers built
 * server-side into `attributionDisplays`, the `day-master-strong` and `star-brightness` requirements and
 * the Ziwei career-attribution card (active, empty catalog). The shipped attribution registry is still
 * empty for Bazi and Ziwei. See docs/research/career-attribution-acceptance.md.
 *
 * 1.4.0: domain framework and relationship attribution infrastructure (MINOR, additive; `REPORT_SCHEMA_SHA256`
 * and the contract digests of `interpretation-context-schema`, `prepare-interpretation-input`,
 * `prepare-interpretation-output` and `validate-interpretation-input` changed; every schema change is an
 * optional field, nothing became required). Adds the optional `route` and `commonDomain` fields of the report
 * v2 `readingContract`, the routing, answer-shape and domain-limitation policy, the Ziwei and Bazi relationship
 * attribution method cards (active, with empty catalogs, so no relationship attribution can reach a user), the
 * `attributionLimitation` method-card field, server-side scoping of the relationship cards to the
 * `relationship_partnership` domain, and a mandatory-core-first ordering of the server instructions. See
 * docs/research/relationship-attribution-acceptance.md and docs/research/domain-framework-phase1a-acceptance.md.
 *
 * 1.5.0: domain framework Phase 2 (MINOR, additive; `REPORT_SCHEMA_SHA256` and the contract digests of
 * `interpretation-context-schema`, `prepare-interpretation-input`, `prepare-interpretation-output` and
 * `validate-interpretation-input` changed; no field became required and `report.version` is unchanged).
 * The one contract change is a ninth `readingContract.commonDomain` value, `inner_life_leisure` (the first
 * extension of an enum on an INPUT field the model sends; client behaviour with a cached `tools/list` is
 * unverified), plus a rewritten description of that field. Adds the closed-block output mechanism (static
 * sentences compared by the validator, widget panels hidden for such a block), the fixed self-harm
 * support sentence and the refusal gate in the server instructions, and three method cards that stay
 * `unavailable`: `ziwei.method.family-property-domain.v1` (wave 2a, deactivated), `bazi.method.family-structure.v1`
 * (wave 2c) and `ziwei.method.inner-life-structure.v1` (wave 2b), so no new interpretation reaches a user.
 * See docs/research/domain-phase2-acceptance.md and docs/research/domain-phase2-2b-design-2026-11-27.md.
 */
export const WORKER_RELEASE_VERSION = "1.5.0";

/** MCP implementation version, kept separate from release manifests to avoid transport drift. */
export const SERVICE_VERSION = WORKER_RELEASE_VERSION;
