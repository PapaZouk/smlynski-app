#!/usr/bin/env node
/**
 * Generate static responsive WebP variants before dev/build.
 * The manifest is consumed by Media and Lightbox; no image server is needed.
 */
import { createHash, randomUUID } from "node:crypto";
import {
  readdir,
  readFile,
  stat,
  writeFile,
  unlink,
  mkdir,
  rename,
} from "node:fs/promises";
import { join, relative, resolve, dirname, extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const RASTER_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const SIZE_THRESHOLD_BYTES = 100 * 1024;
const WIDTHS = [320, 640, 960, 1280, 1920];
const WEBP_QUALITY = 75;

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function webPath(publicDir, file) {
  return `/${relative(publicDir, file).split("\\").join("/")}`;
}

async function existingVariant(file, width) {
  try {
    await stat(file);
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
  const metadata = await sharp(file).metadata();
  if (metadata.format !== "webp" || metadata.width !== width) {
    throw new Error(`Invalid cached image variant: ${file}`);
  }
  return true;
}

export async function optimizeImages(publicDir, manifestPath) {
  const started = Date.now();
  const imagesDir = join(publicDir, "images");
  const optimizedDir = join(publicDir, "optimized", "images");
  const manifest = {};
  const validTargets = new Set();
  const pipelineHash = createHash("sha256")
    .update(await readFile(fileURLToPath(import.meta.url)))
    .update(JSON.stringify(sharp.versions))
    .digest("hex");
  let generated = 0;
  let reused = 0;

  for (const file of await listFiles(imagesDir)) {
    const ext = extname(file).toLowerCase();
    if (!RASTER_EXTENSIONS.has(ext)) continue;
    if (ext !== ".webp" && (await stat(file)).size < SIZE_THRESHOLD_BYTES) continue;

    const bytes = await readFile(file);
    const metadata = await sharp(bytes).metadata();
    if (!metadata.width || !metadata.height || (metadata.pages ?? 1) !== 1) {
      throw new Error(`Unsupported image dimensions or animation: ${file}`);
    }
    const width =
      metadata.orientation && metadata.orientation >= 5 && metadata.orientation <= 8
        ? metadata.height
        : metadata.width;
    const maxWidth = Math.min(width, WIDTHS.at(-1));
    const widths = [...WIDTHS.filter((value) => value < maxWidth), maxWidth];
    const sourcePath = webPath(publicDir, file);
    const hash = createHash("sha256")
      .update(pipelineHash)
      .update(bytes)
      .digest("hex")
      .slice(0, 16);
    const sources = [];

    for (const targetWidth of widths) {
      const reuseWebp =
        ext === ".webp" &&
        targetWidth === width &&
        (!metadata.orientation || metadata.orientation === 1);

      const target = join(
        optimizedDir,
        `${relative(imagesDir, file)}.${hash}-${targetWidth}.webp`,
      );
      validTargets.add(target);
      if (await existingVariant(target, targetWidth)) {
        reused += 1;
      } else {
        await mkdir(dirname(target), { recursive: true });
        const temporary = `${target}.${randomUUID()}.tmp`;
        try {
          if (reuseWebp) {
            await writeFile(temporary, bytes);
          } else {
            const result = await sharp(bytes)
              .rotate()
              .resize({ width: targetWidth, withoutEnlargement: true })
              .webp({ quality: WEBP_QUALITY, lossless: metadata.format === "png" })
              .toFile(temporary);
            if (result.width !== targetWidth) {
              throw new Error(`Incorrect width for ${target}: ${result.width}`);
            }
          }
          await rename(temporary, target);
        } finally {
          try {
            await unlink(temporary);
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
        }
        generated += 1;
      }
      sources.push({ src: webPath(publicDir, target), width: targetWidth });
    }

    manifest[sourcePath] = { sources };
  }

  let removed = 0;
  let existing = [];
  try {
    existing = await listFiles(optimizedDir);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  for (const file of existing) {
    if (!validTargets.has(file)) {
      await unlink(file);
      removed += 1;
    }
  }

  const sortedManifest = Object.fromEntries(
    Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
  );
  await writeFile(manifestPath, `${JSON.stringify(sortedManifest, null, 2)}\n`, "utf8");
  console.log(
    `✓ Images: ${generated} generated, ${reused} reused, ${removed} orphans removed (${Date.now() - started}ms)`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const root = resolve(import.meta.dirname, "..");
  optimizeImages(join(root, "public"), join(root, "src/lib/image-manifest.json")).catch(
    (error) => {
      console.error("Image optimization failed:", error);
      process.exitCode = 1;
    },
  );
}
