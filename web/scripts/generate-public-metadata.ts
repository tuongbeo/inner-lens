import { randomUUID } from "node:crypto";
import {
  mkdir,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ROUTES } from "../src/app/route-manifest";

export const SITE_ORIGIN = "https://inner.lens.io.vn";

export interface MetadataFileSystem {
  mkdir(directory: string): Promise<void>;
  readFile(filePath: string): Promise<Uint8Array>;
  writeFile(filePath: string, contents: string | Uint8Array): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  unlink(filePath: string): Promise<void>;
}

export const nodeMetadataFileSystem: MetadataFileSystem = {
  async mkdir(directory) {
    await mkdir(directory, { recursive: true });
  },
  readFile,
  async writeFile(filePath, contents) {
    await writeFile(filePath, contents);
  },
  rename,
  unlink,
};

interface GenerateOptions {
  urls?: readonly string[];
  fileSystem?: MetadataFileSystem;
}

type MetadataDocument = {
  fileName: "robots.txt" | "sitemap.xml";
  contents: string;
};

function validateCanonicalUrls(urls: readonly string[]): string[] {
  const validated = [...urls];
  if (validated.length !== 20 || new Set(validated).size !== 20) {
    throw new Error(
      `Expected 20 unique canonical URLs, received ${new Set(validated).size}`,
    );
  }
  return validated;
}

export function canonicalUrls(): string[] {
  return validateCanonicalUrls(
    ROUTES.flatMap(({ viPath, enPath }) => [viPath, enPath]).map(
      (pathname) => `${SITE_ORIGIN}${pathname}`,
    ),
  );
}

export function renderRobots(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

function escapeXmlText(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

export function renderSitemap(urls: readonly string[] = canonicalUrls()): string {
  const entries = validateCanonicalUrls(urls)
    .map((url) => `  <url><loc>${escapeXmlText(url)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function isMissingFile(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === "ENOENT"
  );
}

async function cleanup(
  filePaths: readonly string[],
  fileSystem: MetadataFileSystem,
): Promise<unknown[]> {
  const errors: unknown[] = [];
  for (const filePath of filePaths) {
    try {
      await fileSystem.unlink(filePath);
    } catch (error) {
      if (!isMissingFile(error)) errors.push(error);
    }
  }
  return errors;
}

function preservePrimaryError(primary: unknown, recoveryErrors: unknown[]): void {
  if (
    recoveryErrors.length === 0 ||
    primary === null ||
    (typeof primary !== "object" && typeof primary !== "function")
  ) {
    return;
  }
  try {
    Object.defineProperty(primary, "metadataRecoveryErrors", {
      configurable: true,
      value: recoveryErrors,
    });
  } catch {
    // A frozen primary error is still more important than cleanup diagnostics.
  }
}

export async function generatePublicMetadata(
  publicDir: string,
  options: GenerateOptions = {},
): Promise<void> {
  // Both documents are complete and route-validated before any filesystem call.
  const documents: MetadataDocument[] = [
    { fileName: "robots.txt", contents: renderRobots() },
    {
      fileName: "sitemap.xml",
      contents: renderSitemap(options.urls ?? canonicalUrls()),
    },
  ];
  const fileSystem = options.fileSystem ?? nodeMetadataFileSystem;
  const originals = new Map<MetadataDocument["fileName"], Uint8Array | undefined>();

  await fileSystem.mkdir(publicDir);
  for (const { fileName } of documents) {
    try {
      originals.set(fileName, await fileSystem.readFile(path.join(publicDir, fileName)));
    } catch (error) {
      if (!isMissingFile(error)) throw error;
      originals.set(fileName, undefined);
    }
  }

  const transactionId = randomUUID();
  const stagedPaths = documents.map(({ fileName }) =>
    path.join(publicDir, `.${fileName}.staged-${transactionId}`),
  );
  const writeResults = await Promise.allSettled(
    documents.map((document, index) =>
      fileSystem.writeFile(stagedPaths[index], document.contents),
    ),
  );
  const writeFailure = writeResults.find(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  if (writeFailure) {
    preservePrimaryError(writeFailure.reason, await cleanup(stagedPaths, fileSystem));
    throw writeFailure.reason;
  }

  const replaced: MetadataDocument[] = [];
  try {
    for (const [index, document] of documents.entries()) {
      await fileSystem.rename(
        stagedPaths[index],
        path.join(publicDir, document.fileName),
      );
      replaced.push(document);
    }
  } catch (primaryError) {
    const recoveryErrors: unknown[] = [];
    const cleanupPaths = [...stagedPaths];

    for (const document of replaced.reverse()) {
      const targetPath = path.join(publicDir, document.fileName);
      const original = originals.get(document.fileName);
      try {
        if (original === undefined) {
          await fileSystem.unlink(targetPath);
        } else {
          const rollbackPath = path.join(
            publicDir,
            `.${document.fileName}.rollback-${transactionId}`,
          );
          cleanupPaths.push(rollbackPath);
          await fileSystem.writeFile(rollbackPath, original);
          await fileSystem.rename(rollbackPath, targetPath);
        }
      } catch (error) {
        if (!(original === undefined && isMissingFile(error))) recoveryErrors.push(error);
      }
    }

    recoveryErrors.push(...(await cleanup(cleanupPaths, fileSystem)));
    preservePrimaryError(primaryError, recoveryErrors);
    throw primaryError;
  }
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : undefined;

if (invokedPath === import.meta.url) {
  await generatePublicMetadata(path.resolve("web/public"));
}
