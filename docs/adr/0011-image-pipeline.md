# ADR 0011: Build-time image pipeline (sharp → WebP)

## Status

Accepted

## Context

The static export sets `images.unoptimized: true` (ADR 0003), so Next.js serves original files untouched. The migrated `hero-image.jpg` alone was **6.8 MB** — unacceptable for LCP and mobile data. The owner will later provide real photos of varying sizes, so the site needs an automatic optimization step that runs on every build without manual work.

## Decision

- **`scripts/optimize-images.mjs`** runs automatically via `predev` and at the head of `npm run build`. It scans JPEG/PNG files **≥ 100 KB** and WebP files in `public/images/`, and generates responsive WebP variants (**quality 75, widths up to 1920 px, EXIF orientation baked in** via `sharp.rotate()`) into **`public/optimized/images/…`**. PNG sources are encoded losslessly.
- The script writes a manifest to **`src/lib/image-manifest.json`** mapping each source path to its responsive WebP paths and actual widths. Existing WebP files are copied without recompression at their original width when appropriate.
- **`public/optimized/` and the manifest are gitignored** and regenerated on every dev/build run. This deliberately separates _generated_ files from _user-provided_ source images — dropping a real photo into `public/images/` can never be accidentally ignored by a `.webp` pattern.
- **`Media.tsx` and `Lightbox.tsx` wrap images in `<picture>`** with a responsive WebP `srcset`; the original file remains the `<img>` fallback.
- **Priority images (LCP) preload the responsive WebP set**, not the original: `Media` suppresses `next/image`'s own preload and emits a link with matching `imagesrcset` and `imagesizes`.
- Variant paths incorporate a hash of the source and processing settings. Existing variants are validated and reused, and obsolete variants are removed. A changed image receives new URLs, preventing stale static CDN/browser responses without using the Vercel image-optimization cache.

Measured effect: hero 6.8 MB → 349 KB WebP (−95 %), project cover 463 KB → 58 KB.

## Alternatives considered

- **`next/image` loader with a custom loader function** — rejected: the export already disables optimization; fighting the framework for `<picture>` control adds complexity for no gain.
- **Next's built-in image optimization (`images.unoptimized: false`)** — rejected: requires a server runtime / Vercel image CDN dependency, breaking the pure-static guarantee (ADR 0003).
- **Client-side WebP conversion** — rejected: pointless CPU cost in the browser; the original must ship anyway.
- **Committing generated WebP files** — rejected: bloats the repo and risks merge noise; regeneration is cheap and deterministic.

## Consequences

- Every build regenerates the pipeline outputs; a fresh clone needs no manual steps (`predev`/`build` handle it).
- Photos larger than 1920 px are downscaled — owners should not expect full-resolution downloads from the site (by design; originals can be shared directly if needed).
- JPEG/PNG files below the 100 KB threshold (e.g. the 48 KB logo) are served as-is — no `<picture>` wrapper. Existing WebP photos also receive smaller responsive variants.
- Archival originals can be kept outside `public/` to exclude them from the static export. Static assets may still be cached by the CDN or browser; this pipeline does not use Vercel's image-optimization service.
- The ADR 0003 `images.unoptimized` trade-off is now fully contained in the pipeline + `Media`/`Lightbox`.
