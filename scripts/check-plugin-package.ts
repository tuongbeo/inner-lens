import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { parse } from "yaml";

import { assertLocalMarkdownLinks, renderPluginSkills } from "./generate-plugin-skills.js";
import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";

type JsonObject = Record<string, unknown>;

const EXPECTED_SKILLS = [
  "interpret-bazi",
  "interpret-liuyao",
  "interpret-ziwei",
  "synthesize-metaphysics",
] as const;

const REQUIRED_PLUGIN_FIELDS = [
  "name",
  "version",
  "description",
  "repository",
  "author",
  "keywords",
  "skills",
  "mcpServers",
  "interface",
] as const;

const FORBIDDEN_RUNTIME_PACKAGES = new Set([
  "@neondatabase/serverless",
  "@pinecone-database/pinecone",
  "@prisma/client",
  "@qdrant/js-client-rest",
  "@supabase/supabase-js",
  "@upstash/redis",
  "better-sqlite3",
  "chromadb",
  "drizzle-orm",
  "ioredis",
  "knex",
  "milvus-sdk-node",
  "mongodb",
  "mongoose",
  "mysql",
  "mysql2",
  "openai",
  "pg",
  "postgres",
  "prisma",
  "redis",
  "sequelize",
  "sqlite3",
  "weaviate-ts-client",
]);

const FORBIDDEN_RUNTIME_PACKAGE_FRAGMENT = /(?:^|[-_/])(openai|pinecone|chroma(?:db)?|qdrant|weaviate|milvus|pgvector|vector[-_]?db)(?:$|[-_/])/i;
const CREDENTIAL_KEY = /^(?:authorization|api[-_]?key|secret|password|token|credential|client[-_]?secret)$/i;
const SECRET_VALUE = /(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b|\bBearer\s+[A-Za-z0-9._~+/=-]{8,})/i;
const REGISTERED_APP_ID = /^(?:asdk_app_|connector_|templated_apps_)[A-Za-z0-9_-]+$/;

function isRecord(value: unknown): value is JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function staysInside(rootDir: string, candidate: string): boolean {
  const pathFromRoot = relative(rootDir, candidate);
  return pathFromRoot === ""
    || (!pathFromRoot.startsWith(`..${sep}`) && pathFromRoot !== ".." && !isAbsolute(pathFromRoot));
}

function readJson(rootDir: string, relativePath: string, errors: string[]): JsonObject | undefined {
  const absolutePath = join(rootDir, relativePath);
  if (!existsSync(absolutePath)) {
    errors.push(`${relativePath} is required`);
    return undefined;
  }
  try {
    const value = JSON.parse(readFileSync(absolutePath, "utf8")) as unknown;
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

function collectMarkdownFiles(
  rootDir: string,
  relativeDirectory: string,
  errors: string[],
): Map<string, string> {
  const files = new Map<string, string>();
  const pending = [relativeDirectory];
  while (pending.length > 0) {
    const current = pending.pop()!;
    const absolute = join(rootDir, current);
    if (!existsSync(absolute)) continue;
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      const relativePath = join(current, entry.name);
      const entryPath = join(rootDir, relativePath);
      if (entry.isSymbolicLink()) {
        errors.push(`Plugin package surface must not be a symbolic link: ${relativePath}`);
      } else if (entry.isDirectory()) {
        pending.push(relativePath);
      } else if (entry.isFile() && entry.name.endsWith(".md")) {
        files.set(relativePath, readFileSync(entryPath, "utf8"));
      }
    }
  }
  return files;
}

function validateRequiredPluginFields(plugin: JsonObject, errors: string[]): void {
  for (const field of REQUIRED_PLUGIN_FIELDS) {
    if (!(field in plugin)) errors.push(`.codex-plugin/plugin.json is missing required field ${field}`);
  }
  for (const field of ["name", "version", "description", "repository", "skills", "mcpServers"] as const) {
    if (field in plugin && (typeof plugin[field] !== "string" || plugin[field].trim().length === 0)) {
      errors.push(`.codex-plugin/plugin.json field ${field} must be a non-empty string`);
    }
  }
  if ("author" in plugin && !isRecord(plugin.author)) {
    errors.push(".codex-plugin/plugin.json field author must be an object");
  }
  if ("keywords" in plugin && (!Array.isArray(plugin.keywords) || !plugin.keywords.every((value) => typeof value === "string"))) {
    errors.push(".codex-plugin/plugin.json field keywords must be a string array");
  }
  if ("interface" in plugin && !isRecord(plugin.interface)) {
    errors.push(".codex-plugin/plugin.json field interface must be an object");
  }
}

function resolveManifestReference(
  rootDir: string,
  value: unknown,
  expected: string,
  field: string,
  errors: string[],
): void {
  if (value !== expected) {
    errors.push(`.codex-plugin/plugin.json field ${field} must reference ${expected}`);
    return;
  }
  const absolute = resolve(rootDir, value);
  if (!staysInside(rootDir, absolute) || !existsSync(absolute)) {
    errors.push(`.codex-plugin/plugin.json field ${field} references a missing or escaping surface`);
  }
}

function validateMcpManifest(mcp: JsonObject | undefined, errors: string[]): void {
  if (mcp === undefined) return;
  if (!isRecord(mcp.mcpServers) || Object.keys(mcp.mcpServers).length !== 1) {
    errors.push(".mcp.json must declare exactly one production MCP server");
    return;
  }
  const [server] = Object.values(mcp.mcpServers);
  if (!isRecord(server) || server.type !== "http" || typeof server.url !== "string") {
    errors.push(".mcp.json must declare one HTTP server with a production HTTPS MCP URL");
    return;
  }
  try {
    const url = new URL(server.url);
    const localHostname = url.hostname === "localhost"
      || url.hostname === "0.0.0.0"
      || url.hostname === "::1"
      || /^127(?:\.\d{1,3}){3}$/.test(url.hostname);
    if (url.protocol !== "https:" || localHostname || url.username !== "" || url.password !== "") {
      errors.push(".mcp.json must use a credential-free production HTTPS MCP URL");
    }
  } catch {
    errors.push(".mcp.json must use a valid production HTTPS MCP URL");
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

function validateSkills(rootDir: string, errors: string[]): void {
  const skillsDirectory = join(rootDir, "skills");
  if (!existsSync(skillsDirectory)) {
    errors.push("Plugin package must contain exactly four reviewed Skills");
    return;
  }
  const directories = readdirSync(skillsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();
  if (JSON.stringify(directories) !== JSON.stringify([...EXPECTED_SKILLS])) {
    errors.push(`Plugin package must contain exactly four reviewed Skills: ${EXPECTED_SKILLS.join(", ")}`);
  }
  for (const skillName of EXPECTED_SKILLS) {
    const entrypoint = join(skillsDirectory, skillName, "SKILL.md");
    if (!existsSync(entrypoint) || !lstatSync(entrypoint).isFile()) {
      errors.push(`Skill frontmatter for ${skillName} is unavailable because SKILL.md is missing`);
      continue;
    }
    validateSkillFrontmatter(skillName, readFileSync(entrypoint, "utf8"), errors);
  }

  const markdown = collectMarkdownFiles(rootDir, "skills", errors);
  for (const [path, content] of collectMarkdownFiles(rootDir, "references", errors)) markdown.set(path, content);
  try {
    assertLocalMarkdownLinks(markdown, rootDir);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Markdown link validation failed");
  }

  try {
    const generated = renderPluginSkills(omdsCatalogData, rootDir);
    const stale = [...generated].flatMap(([relativePath, content]) => {
      const absolutePath = join(rootDir, relativePath);
      return !existsSync(absolutePath) || readFileSync(absolutePath, "utf8") !== content ? [relativePath] : [];
    });
    if (stale.length > 0) errors.push(`Generated Plugin Skills are stale: ${stale.join(", ")}`);
  } catch (error) {
    errors.push(`Generated Plugin Skill validation failed: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}

function findCredentialKey(value: unknown, path = "manifest"): string | undefined {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = findCredentialKey(item, `${path}[${index}]`);
      if (found !== undefined) return found;
    }
  } else if (isRecord(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (CREDENTIAL_KEY.test(key)) return `${path}.${key}`;
      const found = findCredentialKey(item, `${path}.${key}`);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

function validateNoSecrets(
  manifests: ReadonlyArray<[string, JsonObject | undefined]>,
  markdown: ReadonlyMap<string, string>,
  errors: string[],
): void {
  for (const [name, manifest] of manifests) {
    if (manifest === undefined) continue;
    const credentialKey = findCredentialKey(manifest, name);
    if (credentialKey !== undefined) errors.push(`Plugin package must not contain credential or secret field ${credentialKey}`);
    if (SECRET_VALUE.test(JSON.stringify(manifest))) errors.push(`Plugin package must not contain a credential or secret value in ${name}`);
  }
  for (const [name, content] of markdown) {
    if (SECRET_VALUE.test(content)) errors.push(`Plugin package must not contain a credential or secret value in ${name}`);
  }
}

function validateAppManifest(rootDir: string, plugin: JsonObject | undefined, errors: string[]): JsonObject | undefined {
  const appPath = join(rootDir, ".app.json");
  const appExists = existsSync(appPath);
  if (plugin?.apps === undefined) {
    if (appExists) errors.push(".app.json exists but is not referenced by .codex-plugin/plugin.json");
    return appExists ? readJson(rootDir, ".app.json", errors) : undefined;
  }
  if (plugin.apps !== "./.app.json" || !appExists) {
    errors.push(".app.json may be packaged only with a registered App or connector ID");
    return undefined;
  }
  const app = readJson(rootDir, ".app.json", errors);
  const apps = app?.apps;
  const entries = isRecord(apps) ? Object.values(apps) : [];
  if (
    entries.length === 0
    || !entries.every((entry) => isRecord(entry)
      && typeof entry.id === "string"
      && REGISTERED_APP_ID.test(entry.id))
  ) {
    errors.push(".app.json must contain a registered App or connector ID");
  }
  return app;
}

function isForbiddenRuntimeDependency(name: string): boolean {
  const normalized = name.toLowerCase();
  return FORBIDDEN_RUNTIME_PACKAGES.has(normalized)
    || normalized.startsWith("@openai/")
    || FORBIDDEN_RUNTIME_PACKAGE_FRAGMENT.test(normalized);
}

function validateRuntimeDependencies(packageJson: JsonObject | undefined, errors: string[]): void {
  if (packageJson === undefined) return;
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"] as const) {
    const dependencies = packageJson[field];
    if (dependencies === undefined) continue;
    if (!isRecord(dependencies)) {
      errors.push(`package.json field ${field} must be an object`);
      continue;
    }
    for (const name of Object.keys(dependencies)) {
      if (isForbiddenRuntimeDependency(name)) errors.push(`Forbidden runtime dependency in ${field}: ${name}`);
    }
  }
}

export async function checkPluginPackage(rootDirectory: string): Promise<string[]> {
  const errors: string[] = [];
  let rootDir: string;
  try {
    rootDir = realpathSync(rootDirectory);
  } catch {
    return [`Plugin package root does not exist: ${rootDirectory}`];
  }

  const plugin = readJson(rootDir, ".codex-plugin/plugin.json", errors);
  const mcp = readJson(rootDir, ".mcp.json", errors);
  const packageJson = readJson(rootDir, "package.json", errors);
  if (plugin !== undefined) {
    validateRequiredPluginFields(plugin, errors);
    resolveManifestReference(rootDir, plugin.skills, "./skills/", "skills", errors);
    resolveManifestReference(rootDir, plugin.mcpServers, "./.mcp.json", "mcpServers", errors);
    if (packageJson !== undefined && plugin.version !== packageJson.version) {
      errors.push(".codex-plugin/plugin.json version must match package.json version");
    }
  }
  validateMcpManifest(mcp, errors);
  validateSkills(rootDir, errors);
  validateRuntimeDependencies(packageJson, errors);
  const app = validateAppManifest(rootDir, plugin, errors);
  const markdown = collectMarkdownFiles(rootDir, "skills", errors);
  for (const [path, content] of collectMarkdownFiles(rootDir, "references", errors)) markdown.set(path, content);
  validateNoSecrets([
    [".codex-plugin/plugin.json", plugin],
    [".mcp.json", mcp],
    [".app.json", app],
  ], markdown, errors);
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
