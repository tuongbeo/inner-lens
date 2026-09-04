### Task 3: Finish the authoritative bilingual report widget

**Files:**
- Modify: `src/presentation/report-app.ts`
- Create: `src/presentation/report-i18n.ts`
- Create: `test/presentation/report-app.test.ts`
- Create: `e2e/report-widget.spec.ts`
- Create: `e2e/report-widget.visual.spec.ts`
- Modify: `src/presentation/chart-app.ts`
- Modify: `test/plugin/widget-contract.test.ts`
- Modify: `playwright.config.ts`

**Interfaces:**
- Consumes: `ValidatedInterpretationOutputV1` containing either `validatedReport` or `fallback`.
- Produces: `renderInterpretationReport(output, locale): string` and the MCP resource `ui://widget/inner-lens-report.html`.

- [ ] **Step 1: Write failing semantic and safety tests**

```ts
it.each(["vi", "en"] as const)("renders a complete accessible %s report", (locale) => {
  const document = renderDocument(validatedOutputFixture(), locale);
  expect(document.querySelector("main")).not.toBeNull();
  expect(document.querySelectorAll("[data-evidence-ref]").length).toBeGreaterThan(0);
  expect(document.querySelectorAll("button").length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toContain("undefined");
});

it("never renders invalid candidate prose in fallback mode", () => {
  const html = renderInterpretationReport(invalidAttemptTwoFixture(), "vi");
  expect(html).not.toContain(invalidAttemptTwoFixture().candidateMarker);
  expect(html).toContain("Chỉ hiển thị dữ kiện đã xác minh");
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts`

Expected: FAIL until the shared renderer exists.

- [ ] **Step 3: Implement validated and facts-only views**

Use one visual hierarchy for identity/target, findings, supporting evidence, counter-evidence, limitations, action prompts, and provenance. Translate UI chrome only; preserve canonical IDs, source locators, and user-supplied names exactly. Show the validation status and calculation digest. Never interpolate raw candidate JSON into HTML.

- [ ] **Step 4: Add accessibility, responsive, and visual tests**

Test keyboard traversal, focus visibility, semantic headings, expandable evidence, 320/768/1280 px widths, long Vietnamese text, English parity, reduced motion, light/dark contrast, facts-only state, and each system's report. Store deterministic screenshots in `e2e/__screenshots__/report-widget/`.

- [ ] **Step 5: Run presentation gates**

Run: `npx vitest run test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts && npx playwright test e2e/report-widget.spec.ts e2e/report-widget.visual.spec.ts`

Expected: PASS with reviewed visual diffs.

- [ ] **Step 6: Commit**

```bash
git add src/presentation/report-app.ts src/presentation/report-i18n.ts src/presentation/chart-app.ts test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts e2e/report-widget.spec.ts e2e/report-widget.visual.spec.ts e2e/__screenshots__/report-widget playwright.config.ts
git commit -m "feat: render authoritative interpretation reports"
```

---

