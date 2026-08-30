const UNSAFE_ASSET_CHARACTERS = /[\u0000-\u0020\u007f%\\"'`<>=&:#?]/u;

export function validateRootRelativeAssetUrl(asset: string): string {
  const segments = asset.slice(1).split("/");
  const hasInvalidSegment = segments.some(
    (segment) => !segment || segment === "." || segment === "..",
  );

  if (
    !asset.startsWith("/") ||
    asset.startsWith("//") ||
    asset.includes("//") ||
    UNSAFE_ASSET_CHARACTERS.test(asset) ||
    hasInvalidSegment
  ) {
    throw new Error(`Document assets must use root-relative URLs: ${asset}`);
  }

  return asset;
}
