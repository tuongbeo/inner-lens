import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

import { parse } from "yaml";

import { assertLocalMarkdownLinks, renderPluginSkills } from "./generate-plugin-skills.js";
import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import {
  loadReleaseBundle,
  stableStringify,
  type InnerLensReleaseBundleV1,
} from "../src/release/release-bundle.js";

type JsonObject = Record<string, unknown>;

const EXPECTED_SKILLS = [
  "interpret-bazi",
  "interpret-liuyao",
  "interpret-ziwei",
  "synthesize-metaphysics",
] as const;

const REQUIRED_PLUGIN_FIELDS = [
  "apps",
  "author",
  "description",
  "interface",
  "keywords",
  "mcpServers",
  "name",
  "repository",
  "skills",
  "version",
] as const;

const APPROVED_RUNTIME_DEPENDENCIES = {
  "@js-temporal/polyfill": "0.5.1",
  "@modelcontextprotocol/sdk": "^1.0.0",
  iztro: "2.5.8",
  "lunar-typescript": "1.8.6",
  zod: "^3.24.0",
} as const;
const APPROVED_RUNTIME_DEPENDENCY_NAMES = new Set(Object.keys(APPROVED_RUNTIME_DEPENDENCIES));

const APPROVED_PACKAGE_DIRECTORIES = new Set([
  ".codex-plugin",
  "references",
  "skills",
  "skills/interpret-bazi",
  "skills/interpret-bazi/references",
  "skills/interpret-liuyao",
  "skills/interpret-liuyao/references",
  "skills/interpret-ziwei",
  "skills/interpret-ziwei/references",
  "skills/synthesize-metaphysics",
  "skills/synthesize-metaphysics/references",
]);

const APPROVED_PACKAGE_FILES = new Set([
  ".app.json",
  ".codex-plugin/plugin.json",
  ".mcp.json",
  "package-lock.json",
  "package.json",
  "references/report-contract.md",
  "skills/interpret-bazi/SKILL.md",
  "skills/interpret-bazi/references/method-pack.md",
  "skills/interpret-liuyao/SKILL.md",
  "skills/interpret-liuyao/references/method-pack.md",
  "skills/interpret-ziwei/SKILL.md",
  "skills/interpret-ziwei/references/method-pack.md",
  "skills/synthesize-metaphysics/SKILL.md",
  "skills/synthesize-metaphysics/references/synthesis-contract.md",
]);

/**
 * `loadReleaseBundle()` composes its release contract from the full standards source graph
 * (`standards/activation/`, `standards/sources/`) plus each Skill directory's live content, all
 * read relative to the passed-in `rootDir` -- see `src/release/release-bundle.ts`. That source
 * graph is deliberately never part of the distributed Plugin package (see
 * `STANDARDS_SURFACE_CATEGORIES`/`PROHIBITED_WORKER_PATH_TOKENS` above), so a package-only
 * fixture (the shape unit tests exercise, and the shape actually shipped to users) can never
 * build a release bundle. This file marks its presence: when absent, release-bundle
 * cross-checking below is not applicable and is skipped, exactly like `validateWorkerChunks`
 * skips when `WORKER_ENTRYPOINT` is absent from a package-only fixture.
 */
const RELEASE_BUNDLE_SOURCE_GATE = join("standards", "activation", "method-activation.yaml");
const RELEASE_BUNDLE_SCHEMA_VERSION = "inner-lens.release-bundle.v1";
const RELEASE_BUNDLE_REPORT_VERSION = "inner-lens.interpretation-report.v2";
const RELEASE_BUNDLE_SYSTEMS = ["liuyao", "bazi", "ziwei"] as const;

const PACKAGE_DIRECTORY_ROOTS = [".codex-plugin", "skills", "references"] as const;
const REQUIRED_ROOT_FILES = [".app.json", ".mcp.json", "package.json", "package-lock.json"] as const;
const EXPECTED_APP_MANIFEST = {
  apps: {
    "inner-lens": {
      id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
      category: "Lifestyle",
      required: true,
    },
  },
};
const EXPECTED_MCP_MANIFEST = {
  mcpServers: {
    "inner-lens": {
      type: "http",
      url: "https://inner.lens.io.vn/mcp",
    },
  },
};

const CREDENTIAL_KEYS = new Set([
  "authorization",
  "apikey",
  "xapikey",
  "secret",
  "password",
  "token",
  "credential",
  "clientsecret",
  "accesstoken",
  "privatekey",
  "openaiapikey",
]);
const SECRET_VALUE = /(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b|\bgithub_pat_[A-Za-z0-9_]{16,}\b|\bgh[pousr]_[A-Za-z0-9]{20,}\b|\bxox[baprs]-[A-Za-z0-9-]{16,}\b|\bAKIA[A-Z0-9]{16}\b|\bBearer\s+[A-Za-z0-9._~+/=-]{8,})/i;
const CREDENTIAL_DECLARATION = /^[\t ]*(?:>[\t ]*)?(?:[-*+][\t ]+)?(?:(?:export|env)[\t ]+)?(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([A-Za-z][A-Za-z0-9_.-]*))[\t ]*(?::|=)/;
const INLINE_MAP_DECLARATION = /[{,][\t ]*(?:"([^"\r\n]+)"|'([^'\r\n]+)'|([A-Za-z][A-Za-z0-9_.-]*))[\t ]*:/g;
const WORKER_ENTRYPOINT = "src/index.ts";
const GENERATED_RUNTIME_MANIFEST = "src/standards/generated/runtime-validation-manifest.ts";
const GENERATED_COMPATIBILITY_MANIFEST = "src/standards/generated/compatibility-manifest.ts";
const GENERATED_ATTRIBUTION_CATALOG = "src/standards/generated/attribution-catalog.ts";
const GENERATED_STANDARDS_DIRECTORY = "src/standards/generated/";
const STATIC_IMPORT = /\b(?:import|export)(?:\s+type)?(?:\s+[\s\S]*?\s+from)?\s*["']([^"']+)["']/g;
const DYNAMIC_IMPORT = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
const METHOD_CARD_WORKFLOW_TEXT = new Set(omdsCatalogData.methodCards.flatMap((card) => card.workflow));
/**
 * The private owner attestation register and its schema (Task 1) are
 * metadata-only and never contain private data, but they still must never
 * ship inside the distributed Plugin: the register exists to gate authority
 * review, not to be redistributed. Checked by exact path, independent of
 * the generic `standards/schemas/` allowance below, which otherwise permits
 * shared runtime/compatibility schemas into Worker chunks.
 */
const PROHIBITED_ATTESTATION_PATHS = new Set([
  "standards/sources/private-owner-attestations.yaml",
  "standards/schemas/private-owner-attestation.schema.json",
]);
/** Field/assertion/ID-prefix strings unique to a private owner attestation record; their presence anywhere in distributed content signals a leak. */
const ATTESTATION_LEAK_MARKERS = [
  "evidenceCustodian",
  "repository-content-owner-confirmed",
  "attestorRole",
  "private-owner-attestation",
] as const;
const STANDARDS_SURFACE_CATEGORIES = new Map<string, string>([
  ["activation", "method activation governance"],
  ["disputes", "methodology dispute narratives"],
  ["method-cards", "method-card workflow narratives"],
  ["references", "standards/references path"],
  ["reviews", "methodology review narratives"],
  ["schools", "school governance narratives"],
  ["sources", "standards source narratives"],
  ["vendor", "standards/vendor path"],
]);
const PROJECT_MATERIAL_CATEGORIES = new Map<string, string>([
  ["docs", "project documentation material"],
  ["example", "project example material"],
  ["examples", "project example material"],
  ["fixture", "project fixture material"],
  ["fixtures", "project fixture material"],
  ["reference", "project reference material"],
  ["references", "project reference material"],
  ["source", "project source narrative material"],
  ["sources", "project source narrative material"],
  ["test", "project test material"],
  ["tests", "project test material"],
  ["vendor", "project vendor material"],
]);
const PROHIBITED_WORKER_PATH_TOKENS = new Map<string, string>([
  ["standards/activation", "method activation governance"],
  ["standards/disputes", "methodology dispute narratives"],
  ["standards/method-cards", "method-card workflow narratives"],
  ["standards/references", "standards/references path"],
  ["standards/reviews", "methodology review narratives"],
  ["standards/schools", "school governance narratives"],
  ["standards/sources", "standards source narratives"],
  ["standards/vendor", "standards/vendor path"],
]);

function isRecord(value: unknown): value is JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizePath(path: string): string {
  return sep === "/" ? path : path.split(sep).join("/");
}

function staysInside(rootDir: string, candidate: string): boolean {
  const pathFromRoot = relative(rootDir, candidate);
  return pathFromRoot === ""
    || (!pathFromRoot.startsWith(`..${sep}`) && pathFromRoot !== ".." && !isAbsolute(pathFromRoot));
}

function tryLstat(path: string): ReturnType<typeof lstatSync> | undefined {
  try {
    return lstatSync(path);
  } catch {
    return undefined;
  }
}

function readConfinedRegularFile(
  rootDir: string,
  relativePath: string,
  errors: string[],
): string | undefined {
  const absolutePath = resolve(rootDir, relativePath);
  const status = tryLstat(absolutePath);
  if (
    !staysInside(rootDir, absolutePath)
    || status === undefined
    || status.isSymbolicLink()
    || !status.isFile()
  ) {
    errors.push(`Required package file ${relativePath} must be a regular non-symlink file inside the package root`);
    return undefined;
  }
  const realPath = realpathSync(absolutePath);
  if (!staysInside(rootDir, realPath)) {
    errors.push(`Required package file ${relativePath} must be a regular non-symlink file inside the package root`);
    return undefined;
  }
  return readFileSync(realPath, "utf8");
}

function workerModulePath(rootDir: string, currentPath: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const imported = resolve(dirname(currentPath), specifier);
  const candidates = specifier.endsWith(".js")
    ? [`${imported.slice(0, -3)}.ts`, imported]
    : [imported, `${imported}.ts`, join(imported, "index.ts")];
  return candidates.find((candidate) => existsSync(candidate));
}

function workerImportSpecifiers(source: string): string[] {
  const specifiers = new Set<string>();
  for (const expression of [STATIC_IMPORT, DYNAMIC_IMPORT]) {
    expression.lastIndex = 0;
    for (const match of source.matchAll(expression)) specifiers.add(match[1]!);
  }
  return [...specifiers];
}

function workerPathCategory(relativePath: string): string | undefined {
  if (PROHIBITED_ATTESTATION_PATHS.has(relativePath)) {
    return "private owner attestation material";
  }
  if (
    relativePath === GENERATED_RUNTIME_MANIFEST
    || relativePath === GENERATED_COMPATIBILITY_MANIFEST
    || relativePath === GENERATED_ATTRIBUTION_CATALOG
    || relativePath.startsWith("standards/schemas/")
  ) {
    return undefined;
  }
  if (relativePath.startsWith(GENERATED_STANDARDS_DIRECTORY)) {
    return "unapproved generated standards data";
  }

  const segments = relativePath.split("/").filter(Boolean);
  if (segments[0] === "standards") {
    const category = STANDARDS_SURFACE_CATEGORIES.get(segments[1] ?? "");
    return category ?? "standards governance material";
  }
  for (const segment of segments) {
    const category = PROJECT_MATERIAL_CATEGORIES.get(segment);
    if (category) return category;
  }
  return undefined;
}

function validateWorkerChunks(rootDir: string, errors: string[]): void {
  const entrypoint = resolve(rootDir, WORKER_ENTRYPOINT);
  if (!existsSync(entrypoint)) return;

  const pending = [entrypoint];
  const visited = new Set<string>();
  let ordinal = 0;
  while (pending.length > 0) {
    const chunk = pending.pop()!;
    if (visited.has(chunk)) continue;
    visited.add(chunk);
    ordinal += 1;

    const relativePath = normalizePath(relative(rootDir, chunk));
    const content = readConfinedRegularFile(rootDir, relativePath, errors);
    if (content === undefined) continue;
    const category = workerPathCategory(relativePath);
    if (category) {
      errors.push(`Worker chunk #${ordinal} imports prohibited ${category}`);
    }
    if ([...METHOD_CARD_WORKFLOW_TEXT].some((workflow) => content.includes(workflow))) {
      errors.push(`Worker chunk #${ordinal} contains method-card workflow text`);
    }
    for (const [pathToken, pathCategory] of PROHIBITED_WORKER_PATH_TOKENS) {
      if (content.includes(pathToken)) {
        errors.push(`Worker chunk #${ordinal} contains prohibited ${pathCategory}`);
      }
    }
    for (const marker of ATTESTATION_LEAK_MARKERS) {
      if (content.includes(marker)) {
        errors.push(`Worker chunk #${ordinal} contains private owner attestation field ${marker}`);
      }
    }

    for (const specifier of workerImportSpecifiers(content)) {
      const imported = workerModulePath(rootDir, chunk, specifier);
      if (imported !== undefined) pending.push(imported);
    }
  }
}

function validatePackageSurface(rootDir: string, errors: string[]): Map<string, string> {
  const contents = new Map<string, string>();

  for (const root of PACKAGE_DIRECTORY_ROOTS) {
    const absoluteRoot = resolve(rootDir, root);
    const rootStatus = tryLstat(absoluteRoot);
    if (
      rootStatus === undefined
      || rootStatus.isSymbolicLink()
      || !rootStatus.isDirectory()
      || !staysInside(rootDir, realpathSync(absoluteRoot))
    ) {
      errors.push(`Required package directory ${root} must be a regular non-symlink directory inside the package root`);
      continue;
    }

    const pending = [root];
    let entryOrdinal = 0;
    while (pending.length > 0) {
      const current = pending.pop()!;
      const entries = readdirSync(resolve(rootDir, current), { withFileTypes: true })
        .sort((left, right) => left.name.localeCompare(right.name));
      for (const entry of entries) {
        entryOrdinal += 1;
        const relativePath = normalizePath(join(current, entry.name));
        if (entry.isSymbolicLink()) {
          errors.push(`Package surface ${root} contains symbolic link entry #${entryOrdinal}`);
          continue;
        }
        if (entry.isDirectory()) {
          if (entry.name.startsWith(".")) {
            errors.push(`Package surface ${root} contains hidden directory #${entryOrdinal}`);
            pending.push(relativePath);
            continue;
          }
          if (!APPROVED_PACKAGE_DIRECTORIES.has(relativePath)) {
            errors.push(`Package surface ${root} contains unapproved directory #${entryOrdinal}`);
          }
          pending.push(relativePath);
          continue;
        }
        if (entry.isFile()) {
          if (entry.name.startsWith(".")) {
            errors.push(`Package surface ${root} contains hidden dot file #${entryOrdinal}`);
            continue;
          }
          if (!APPROVED_PACKAGE_FILES.has(relativePath)) {
            errors.push(`Package surface ${root} contains unapproved regular file #${entryOrdinal}`);
            continue;
          }
          const content = readConfinedRegularFile(rootDir, relativePath, errors);
          if (content !== undefined) contents.set(relativePath, content);
          continue;
        }
        errors.push(`Package surface ${root} contains unapproved special entry #${entryOrdinal}`);
      }
    }
  }

  for (const relativePath of REQUIRED_ROOT_FILES) {
    const content = readConfinedRegularFile(rootDir, relativePath, errors);
    if (content !== undefined) contents.set(relativePath, content);
  }

  for (const relativePath of APPROVED_PACKAGE_FILES) {
    if (!contents.has(relativePath)) errors.push(`Approved package file ${relativePath} is missing`);
  }

  return contents;
}

function parseJsonFile(
  contents: ReadonlyMap<string, string>,
  relativePath: string,
  errors: string[],
): JsonObject | undefined {
  const content = contents.get(relativePath);
  if (content === undefined) return undefined;
  try {
    const value = JSON.parse(content) as unknown;
    if (!isRecord(value)) {
      errors.push(`${relativePath} must contain a JSON object`);
      return undefined;
    }
    return value;
  } catch {
    errors.push(`${relativePath} must contain valid JSON`);
    return undefined;
  }
}

function validateRequiredPluginFields(plugin: JsonObject, errors: string[]): void {
  if (!isDeepStrictEqual(Object.keys(plugin).sort(), [...REQUIRED_PLUGIN_FIELDS])) {
    errors.push(".codex-plugin/plugin.json must contain exactly the approved fields");
  }
  for (const field of ["name", "version", "description", "repository", "skills", "mcpServers", "apps"] as const) {
    if (typeof plugin[field] !== "string" || plugin[field].trim().length === 0) {
      errors.push(`.codex-plugin/plugin.json field ${field} must be a non-empty string`);
    }
  }
  if (!isRecord(plugin.author)) errors.push(".codex-plugin/plugin.json field author must be an object");
  if (!Array.isArray(plugin.keywords) || !plugin.keywords.every((value) => typeof value === "string")) {
    errors.push(".codex-plugin/plugin.json field keywords must be a string array");
  }
  if (!isRecord(plugin.interface)) errors.push(".codex-plugin/plugin.json field interface must be an object");
}

function validateManifestReference(value: unknown, expected: string, field: string, errors: string[]): void {
  if (value !== expected) errors.push(`.codex-plugin/plugin.json field ${field} must reference ${expected}`);
}

function validateMcpManifest(mcp: JsonObject | undefined, errors: string[]): void {
  if (mcp !== undefined && !isDeepStrictEqual(mcp, EXPECTED_MCP_MANIFEST)) {
    errors.push(".mcp.json must equal the exact production MCP manifest and production HTTPS MCP URL without extra configuration");
  }
}

function validateAppManifest(app: JsonObject | undefined, errors: string[]): void {
  if (app !== undefined && !isDeepStrictEqual(app, EXPECTED_APP_MANIFEST)) {
    errors.push(".app.json must equal the exact registered App mapping");
  }
}

function validateSkillFrontmatter(skillName: string, markdown: string, errors: string[]): void {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(markdown);
  if (match === null) {
    errors.push(`Skill frontmatter for ${skillName} is missing or malformed`);
    return;
  }
  try {
    const frontmatter = parse(match[1]!) as unknown;
    if (
      !isRecord(frontmatter)
      || frontmatter.name !== skillName
      || typeof frontmatter.description !== "string"
      || frontmatter.description.trim().length === 0
    ) {
      errors.push(`Skill frontmatter for ${skillName} must declare its directory name and a description`);
    }
  } catch {
    errors.push(`Skill frontmatter for ${skillName} must be valid YAML`);
  }
}

function validateSkills(
  rootDir: string,
  contents: ReadonlyMap<string, string>,
  errors: string[],
): void {
  const skillsDirectory = resolve(rootDir, "skills");
  const status = tryLstat(skillsDirectory);
  if (status === undefined || status.isSymbolicLink() || !status.isDirectory()) {
    errors.push("Plugin package must contain exactly four reviewed Skills");
    return;
  }
  const directories = readdirSync(skillsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  if (!isDeepStrictEqual(directories, [...EXPECTED_SKILLS])) {
    errors.push(`Plugin package must contain exactly four reviewed Skills: ${EXPECTED_SKILLS.join(", ")}`);
  }
  for (const skillName of EXPECTED_SKILLS) {
    const relativePath = `skills/${skillName}/SKILL.md`;
    const markdown = contents.get(relativePath);
    if (markdown === undefined) {
      errors.push(`Skill frontmatter for ${skillName} is unavailable because SKILL.md is missing`);
    } else {
      validateSkillFrontmatter(skillName, markdown, errors);
    }
  }

  const markdown = new Map([...contents].filter(([path]) => path.endsWith(".md")));
  try {
    assertLocalMarkdownLinks(markdown, rootDir);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Markdown link validation failed");
  }

  try {
    const generated = renderPluginSkills(omdsCatalogData, rootDir);
    const stale = [...generated].flatMap(([relativePath, expected]) =>
      contents.get(relativePath) === expected ? [] : [relativePath]);
    if (stale.length > 0) errors.push(`Generated Plugin Skills are stale: ${stale.join(", ")}`);
  } catch (error) {
    errors.push(`Generated Plugin Skill validation failed: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

/**
 * Recomputes a packaged Skill's content digest using exactly `skillDirectoryDigest`'s algorithm
 * (`src/release/release-bundle.ts`: sorted `{ path, content }` records, `stableStringify`,
 * sha256), but sourced from this checker's own already symlink-confined, allowlist-filtered
 * `contents` map instead of an independent filesystem walk. Any divergence from the release
 * bundle's own `skillDigest` therefore means the release bundle's view of a Skill (what other
 * tools, e.g. `get_cross_method_evidence`'s "same release" gate, treat as canonical) has drifted
 * from what this exact package surface actually ships -- for example an extra file present on
 * disk that this checker's allowlist rejected and excluded from `contents`.
 */
function packagedSkillDigest(contents: ReadonlyMap<string, string>, skillId: string): string {
  const prefix = `skills/${skillId}/`;
  const files = [...contents]
    .filter(([relativePath]) => relativePath.startsWith(prefix))
    .map(([relativePath, content]) => ({ path: relativePath.slice(prefix.length), content }))
    .sort((left, right) => left.path.localeCompare(right.path));
  return `sha256:${createHash("sha256").update(stableStringify(files)).digest("hex")}`;
}

function validateReleaseBundleDigests(
  rootDir: string,
  contents: ReadonlyMap<string, string>,
  errors: string[],
): void {
  if (!existsSync(resolve(rootDir, RELEASE_BUNDLE_SOURCE_GATE))) return;

  let bundle: InnerLensReleaseBundleV1;
  try {
    bundle = loadReleaseBundle(rootDir);
  } catch (error) {
    errors.push(`Release bundle failed to build for the packaged surface: ${error instanceof Error ? error.message : "unknown error"}`);
    return;
  }

  if (bundle.schemaVersion !== RELEASE_BUNDLE_SCHEMA_VERSION) {
    errors.push(`Release bundle schemaVersion must equal ${RELEASE_BUNDLE_SCHEMA_VERSION}`);
  }
  if (bundle.reportVersion !== RELEASE_BUNDLE_REPORT_VERSION) {
    errors.push(`Release bundle reportVersion must equal ${RELEASE_BUNDLE_REPORT_VERSION}`);
  }
  for (const system of RELEASE_BUNDLE_SYSTEMS) {
    if (bundle.systems[system]?.status !== "active") {
      errors.push(`Release bundle must declare system ${system} active for a completed release`);
    }
  }
  for (const skillName of EXPECTED_SKILLS) {
    const expectedDigest = bundle.skills[skillName]?.digest;
    if (expectedDigest === undefined) {
      errors.push(`Release bundle is missing a digest for Skill ${skillName}`);
      continue;
    }
    if (packagedSkillDigest(contents, skillName) !== expectedDigest) {
      errors.push(`Release bundle digest for Skill ${skillName} does not match the packaged Skill content`);
    }
  }
}

function isCredentialKey(key: string): boolean {
  const canonicalKey = key
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return CREDENTIAL_KEYS.has(canonicalKey);
}

function credentialDeclarationKeys(line: string): string[] {
  const direct = CREDENTIAL_DECLARATION.exec(line);
  const directKey = direct?.[1] ?? direct?.[2] ?? direct?.[3];
  const inlineKeys = [...line.matchAll(INLINE_MAP_DECLARATION)]
    .map((match) => match[1] ?? match[2] ?? match[3])
    .filter((key): key is string => key !== undefined);
  return directKey === undefined ? inlineKeys : [directKey, ...inlineKeys];
}

function findCredentialField(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(findCredentialField);
  if (!isRecord(value)) return false;
  return Object.entries(value).some(([key, item]) => isCredentialKey(key) || findCredentialField(item));
}

function validateNoSecrets(
  parsedFiles: ReadonlyArray<[string, JsonObject | undefined]>,
  contents: ReadonlyMap<string, string>,
  errors: string[],
): void {
  for (const [relativePath, value] of parsedFiles) {
    if (value !== undefined && findCredentialField(value)) {
      errors.push(`Plugin package must not contain a credential or secret field in ${relativePath}`);
    }
  }
  for (const [relativePath, content] of contents) {
    if (relativePath.endsWith(".md")) {
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(content);
      if (frontmatter !== null) {
        try {
          if (findCredentialField(parse(frontmatter[1]!) as unknown)) {
            errors.push(`Plugin package must not contain a credential or secret field in ${relativePath} frontmatter`);
          }
        } catch {
          // Frontmatter validity is reported by the Skill validator. Continue
          // with declaration and token scans so malformed YAML cannot hide a key.
        }
      }
    }
    let declarationOrdinal = 0;
    for (const line of content.split(/\r?\n/)) {
      for (const key of credentialDeclarationKeys(line)) {
        if (isCredentialKey(key)) {
          declarationOrdinal += 1;
          errors.push(`Plugin package must not contain a credential or secret declaration in ${relativePath} at declaration #${declarationOrdinal}`);
        }
      }
    }
    if (SECRET_VALUE.test(content)) {
      errors.push(`Plugin package must not contain credential or secret content in ${relativePath}`);
    }
  }
}

function validateNoAttestationLeak(
  contents: ReadonlyMap<string, string>,
  errors: string[],
): void {
  for (const [relativePath, content] of contents) {
    for (const marker of ATTESTATION_LEAK_MARKERS) {
      if (content.includes(marker)) {
        errors.push(`Plugin package must not contain private owner attestation field ${marker} in ${relativePath}`);
      }
    }
  }
}

function isCanonicalSha512Integrity(value: unknown): boolean {
  if (typeof value !== "string" || !value.startsWith("sha512-")) return false;
  const digest = value.slice("sha512-".length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(digest)) return false;
  const decoded = Buffer.from(digest, "base64");
  return decoded.length === 64 && decoded.toString("base64") === digest;
}

function validateRuntimeDependencies(
  packageJson: JsonObject | undefined,
  packageLock: JsonObject | undefined,
  errors: string[],
): void {
  if (packageJson === undefined) return;
  const observed = new Set<string>();
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"] as const) {
    const dependencies = packageJson[field];
    if (dependencies === undefined) continue;
    if (!isRecord(dependencies)) {
      errors.push(`package.json field ${field} must be an object`);
      continue;
    }
    let ordinal = 0;
    for (const [name, version] of Object.entries(dependencies)) {
      ordinal += 1;
      if (typeof version !== "string") errors.push(`package.json field ${field} entry #${ordinal} must use a string version`);
      if (!APPROVED_RUNTIME_DEPENDENCY_NAMES.has(name)) {
        errors.push(`Unreviewed runtime dependency in ${field} at entry #${ordinal}`);
      } else if (version !== APPROVED_RUNTIME_DEPENDENCIES[name as keyof typeof APPROVED_RUNTIME_DEPENDENCIES]) {
        errors.push(`Approved runtime dependency in ${field} at entry #${ordinal} must use its exact reviewed version specifier`);
      }
      if (observed.has(name)) errors.push(`Runtime dependency is duplicated across package fields at entry #${ordinal}`);
      observed.add(name);
    }
  }
  if (
    !isDeepStrictEqual(packageJson.dependencies, APPROVED_RUNTIME_DEPENDENCIES)
    || !isDeepStrictEqual([...observed].sort(), [...APPROVED_RUNTIME_DEPENDENCY_NAMES].sort())
  ) {
    errors.push("Runtime dependencies must be exactly the four approved current packages");
  }

  const devDependencies = packageJson.devDependencies;
  if (!isRecord(devDependencies)) {
    errors.push("package.json field devDependencies must be an object");
  } else {
    let ordinal = 0;
    for (const version of Object.values(devDependencies)) {
      ordinal += 1;
      if (typeof version !== "string") errors.push(`package.json field devDependencies entry #${ordinal} must use a string version`);
    }
  }

  if (packageLock === undefined) return;
  const packages = packageLock.packages;
  if (!isRecord(packages)) {
    errors.push("package-lock packages must be an object");
    return;
  }
  const lockRoot = packages[""];
  if (!isRecord(lockRoot) || !isDeepStrictEqual(lockRoot.dependencies, APPROVED_RUNTIME_DEPENDENCIES)) {
    errors.push("package-lock root runtime dependency map must equal the exact reviewed version specifiers");
  }
  for (const name of APPROVED_RUNTIME_DEPENDENCY_NAMES) {
    const locked = packages[`node_modules/${name}`];
    if (!isRecord(locked) || typeof locked.version !== "string" || typeof locked.resolved !== "string") {
      errors.push("package-lock must contain a registry resolution for approved runtime dependency");
      continue;
    }
    const archiveName = name.includes("/") ? name.slice(name.lastIndexOf("/") + 1) : name;
    const expectedResolution = `https://registry.npmjs.org/${name}/-/${archiveName}-${locked.version}.tgz`;
    if (
      locked.resolved !== expectedResolution
      || !isCanonicalSha512Integrity(locked.integrity)
      || locked.link === true
    ) {
      errors.push("package-lock must contain a registry resolution for approved runtime dependency");
    }
  }
}

export async function checkPluginPackage(rootDirectory: string): Promise<string[]> {
  const errors: string[] = [];
  let rootDir: string;
  try {
    rootDir = realpathSync(rootDirectory);
  } catch {
    return ["Plugin package root does not exist"];
  }

  const contents = validatePackageSurface(rootDir, errors);
  const plugin = parseJsonFile(contents, ".codex-plugin/plugin.json", errors);
  const app = parseJsonFile(contents, ".app.json", errors);
  const mcp = parseJsonFile(contents, ".mcp.json", errors);
  const packageJson = parseJsonFile(contents, "package.json", errors);
  const packageLock = parseJsonFile(contents, "package-lock.json", errors);

  if (plugin !== undefined) {
    validateRequiredPluginFields(plugin, errors);
    validateManifestReference(plugin.skills, "./skills/", "skills", errors);
    validateManifestReference(plugin.mcpServers, "./.mcp.json", "mcpServers", errors);
    validateManifestReference(plugin.apps, "./.app.json", "apps", errors);
    if (packageJson !== undefined && plugin.version !== packageJson.version) {
      errors.push(".codex-plugin/plugin.json version must match package.json version");
    }
  }
  validateMcpManifest(mcp, errors);
  validateAppManifest(app, errors);
  validateSkills(rootDir, contents, errors);
  validateReleaseBundleDigests(rootDir, contents, errors);
  validateWorkerChunks(rootDir, errors);
  validateRuntimeDependencies(packageJson, packageLock, errors);
  validateNoSecrets([
    [".codex-plugin/plugin.json", plugin],
    [".app.json", app],
    [".mcp.json", mcp],
    ["package.json", packageJson],
    ["package-lock.json", packageLock],
  ], contents, errors);
  validateNoAttestationLeak(contents, errors);
  return [...new Set(errors)].sort();
}

async function runCli(): Promise<void> {
  const errors = await checkPluginPackage(process.cwd());
  if (errors.length === 0) {
    process.stdout.write("Plugin package conformance passed.\n");
    return;
  }
  process.stderr.write(`${errors.map((error) => `- ${error}`).join("\n")}\n`);
  process.exitCode = 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli();
}
