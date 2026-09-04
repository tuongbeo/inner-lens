### Task 6: Perform independent security and methodology release reviews

**Files:**
- Create: `docs/reviews/full-release-methodology-review.md`
- Create: `docs/reviews/full-release-security-review.md`
- Create: `test/release/review-gate.test.ts`
- Modify: `compatibility/inner-lens-compatibility.yaml`

**Interfaces:**
- Consumes: the release candidate commit and complete diff against `origin/main`.
- Produces: two independent review records pinned to one commit SHA and a release-gate decision.

- [ ] **Step 1: Write a failing review-gate test**

```ts
it("requires methodology and security approval for the same release candidate", () => {
  expect(releaseReviews.map(({ reviewType }) => reviewType).sort()).toEqual(["methodology", "security"]);
  expect(new Set(releaseReviews.map(({ commitSha }) => commitSha)).size).toBe(1);
  expect(releaseReviews.every(({ decision }) => decision === "approved")).toBe(true);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/review-gate.test.ts`

Expected: FAIL because independent reviews are absent.

- [ ] **Step 3: Run the methodology review**

Assign an agent/reviewer who did not implement the reviewed tasks. Audit source authority, school isolation, calculation/interpretation separation, claim/evidence ownership, temporal boundaries, counterchecks, bilingual safety, and absence of corpus/LLM/statistical evaluation. Record every finding with file/line and disposition. Fix findings through TDD, rerun the affected gate, and request re-review of the new SHA.

- [ ] **Step 4: Run the security/privacy review**

Assign a different reviewer. Audit raw-input/error leakage, HTML injection, schema denial-of-service limits, package path traversal, secret inclusion, CORS assumptions, rate-limit documentation, MCP annotations, external network calls, logging, dependency advisories, and birth-data persistence. Fix findings through regression tests and rerun the gate.

- [ ] **Step 5: Pin approvals to the final candidate**

Update both records and the compatibility manifest with the same actual commit SHA only after all findings are closed. Do not write a prospective SHA or self-approval.

Run: `npx vitest run test/release/review-gate.test.ts && npm run check:full-release`

Expected: PASS.

- [ ] **Step 6: Commit the review gate**

```bash
git add docs/reviews/full-release-methodology-review.md docs/reviews/full-release-security-review.md test/release/review-gate.test.ts compatibility/inner-lens-compatibility.yaml
git commit -m "docs: approve full interpretation release"
```

---

