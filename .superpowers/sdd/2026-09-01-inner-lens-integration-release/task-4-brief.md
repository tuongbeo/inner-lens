### Task 4: Package the complete personal plugin and App mapping

**Files:**
- Create: `.app.json`
- Modify: `.codex-plugin/plugin.json`
- Modify: `.mcp.json`
- Modify: `scripts/check-plugin-package.ts`
- Modify: `test/plugin/manifest.test.ts`
- Modify: `test/plugin/package-check.test.ts`
- Modify: `README.md`
- Modify: `docs/connect-chatgpt.md`

**Interfaces:**
- Consumes: four generated Skills, production MCP URL, App connection ID, release bundle.
- Produces: an installable personal plugin rooted at the repository.

- [ ] **Step 1: Write failing package assertions**

```ts
it("maps the existing Inner Lens App connection", () => {
  expect(appManifest).toEqual({
    apps: {
      "inner-lens": {
        id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
        category: "Lifestyle",
        required: true,
      },
    },
  });
  expect(pluginManifest.apps).toBe("./.app.json");
});

it("preserves production MCP and exactly four Skill identities", () => {
  expect(mcpManifest.mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
  expect(discoverSkillIds()).toEqual([
    "interpret-bazi",
    "interpret-liuyao",
    "interpret-ziwei",
    "synthesize-metaphysics",
  ]);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts`

Expected: FAIL because `.app.json` and the `apps` manifest entry are absent on this branch.

- [ ] **Step 3: Create the exact App mapping and preserve MCP configuration**

```json
{
  "apps": {
    "inner-lens": {
      "id": "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
      "category": "Lifestyle",
      "required": true
    }
  }
}
```

Add `"apps": "./.app.json"` beside `skills` and `mcpServers` in `.codex-plugin/plugin.json`. Keep `.mcp.json` at the production endpoint. Do not recreate or rename Skill directories.

- [ ] **Step 4: Strengthen package validation and connection documentation**

Make the checker validate the exact App ID, production HTTPS URL, four Skill entrypoints, release-bundle digests, no secret files, no symlink escape, no missing Skill references, and no stale generated file. Document personal marketplace installation and a new-chat selected-App test; do not claim `.app.json` alone proves installation or authorization.

- [ ] **Step 5: Run package gates**

Run: `npm run check:skills && npm run check:plugin && npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts test/plugin/skills.test.ts test/plugin/skills-forward.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add .app.json .codex-plugin/plugin.json .mcp.json scripts/check-plugin-package.ts test/plugin/manifest.test.ts test/plugin/package-check.test.ts README.md docs/connect-chatgpt.md
git commit -m "feat: package Inner Lens personal plugin"
```

---

