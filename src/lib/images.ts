import imageManifest from "@/lib/image-manifest.json";

/** Absolute fallback placeholder served from /public. */
export const FALLBACK_IMAGE = "/images/placeholder.svg";

/** One entry of the build-time image manifest (scripts/optimize-images.mjs). */
export interface OptimizedImage {
  sources: { src: string; width: number }[];
}

/** Resolve a content image path to something renderable.
 *
 * Returns the fallback placeholder when the path is missing/empty, or when a
 * file that used to come from the API has not been provided yet.
 * See docs/adr/0005-media-placeholders.md.
 */
export function resolveImage(src: string | null | undefined): string {
  if (!src || src.trim() === "") {
    return FALLBACK_IMAGE;
  }
  return src;
}

/**
 * Look up responsive WebP sources of an image path, if generated.
 *
 * The manifest is produced by `npm run optimize:images` (runs automatically
 * before dev/build). Unknown paths (placeholders, SVGs, small files) return
 * undefined and render as plain <img>.
 */
export function optimizedVariant(resolvedSrc: string): OptimizedImage | undefined {
  const manifest: Record<string, OptimizedImage> = imageManifest;
  return manifest[resolvedSrc];
}

export function imageSrcSet(image: OptimizedImage): string {
  return image.sources.map(({ src, width }) => `${src} ${width}w`).join(", ");
}
