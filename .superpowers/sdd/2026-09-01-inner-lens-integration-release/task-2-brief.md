### Task 2: Enforce validated-only cross-method synthesis

**Files:**
- Create: `src/interpretation/runtime/cross-method-report.ts`
- Create: `test/interpretation/cross-method-report.test.ts`
- Modify: `src/tools/cross-method-overlap.ts`
- Modify: `skills/synthesize-metaphysics/SKILL.md`
- Modify: `skills/synthesize-metaphysics/references/synthesis-contract.md`
- Modify: `test/plugin/synthesis-skill.test.ts`

**Interfaces:**
- Consumes: two or three `InterpretationReportV2` values already accepted by `validate_interpretation_report` under one release bundle.
- Produces: `buildCrossMethodEvidenceView(input): CrossMethodEvidenceViewV1`; does not produce a new divination conclusion.

- [ ] **Step 1: Write failing synthesis tests**

```ts
it("accepts only reports validated under the same release bundle", () => {
  expect(() => buildCrossMethodEvidenceView(mixedBundleReports())).toThrow(/release bundle/i);
});

it("labels overlap and divergence without converting them into proof", () => {
  const view = buildCrossMethodEvidenceView(validatedThreeSystemReports());
  expect(view.sections.map(({ kind }) => kind)).toEqual(expect.arrayContaining(["overlap", "divergence", "limitation"]));
  expect(JSON.stringify(view)).not.toMatch(/therefore.*will|chắc chắn|định mệnh/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts`

Expected: FAIL because legacy synthesis is not report-v2 bound.

- [ ] **Step 3: Implement evidence-only synthesis**

Match blocks by explicit user domain and validated claim-rule metadata. Preserve each system's school, target, evidence, counter-evidence, confidence qualifier, and limitations. Label agreement as `overlap` and disagreement as `divergence`; never raise confidence because multiple traditional systems use similar words.

- [ ] **Step 4: Regenerate the router Skill**

The router requires separate canonical calculation and validation for each selected system before synthesis. It must never cite raw model prose, an invalid report, or a report from a different release bundle. Keep all four Skill directories intact.

- [ ] **Step 5: Run tests**

Run: `npm run generate:skills && npx vitest run test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts test/cross-method-overlap.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/cross-method-report.ts src/tools/cross-method-overlap.ts skills/synthesize-metaphysics test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts
git commit -m "feat: bind cross-method synthesis to validated reports"
```

---

