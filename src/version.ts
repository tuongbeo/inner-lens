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
 */
export const WORKER_RELEASE_VERSION = "1.1.0";

/** MCP implementation version, kept separate from release manifests to avoid transport drift. */
export const SERVICE_VERSION = WORKER_RELEASE_VERSION;
