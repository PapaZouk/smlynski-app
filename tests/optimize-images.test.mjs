import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { optimizeImages } from "../scripts/optimize-images.mjs";

test("generates responsive, oriented variants and invalidates changed sources", async () => {
  const root = await mkdtemp(join(tmpdir(), "smlynski-images-"));
  const publicDir = join(root, "public");
  const images = join(publicDir, "images");
  const manifestPath = join(root, "manifest.json");
  await mkdir(images, { recursive: true });

  try {
    const jpeg = join(images, "photo.jpg");
    const png = join(images, "photo.png");
    const webp = join(images, "small.webp");
    const pixels = randomBytes(1200 * 800 * 3);
    await sharp(pixels, { raw: { width: 1200, height: 800, channels: 3 } })
      .jpeg({ quality: 90 })
      .withMetadata({ orientation: 6 })
      .toFile(jpeg);
    const transparentPixels = randomBytes(700 * 600 * 4);
    await sharp(transparentPixels, { raw: { width: 700, height: 600, channels: 4 } })
      .png()
      .toFile(png);
    await sharp({
      create: { width: 600, height: 450, channels: 3, background: "blue" },
    })
      .webp()
      .toFile(webp);

    await optimizeImages(publicDir, manifestPath);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const jpgSources = manifest["/images/photo.jpg"].sources;
    const pngSources = manifest["/images/photo.png"].sources;
    const webpSources = manifest["/images/small.webp"].sources;
    assert.deepEqual(
      jpgSources.map((source) => source.width),
      [320, 640, 800],
    );
    assert.deepEqual(
      pngSources.map((source) => source.width),
      [320, 640, 700],
    );
    assert.deepEqual(
      webpSources.map((source) => source.width),
      [320, 600],
    );
    assert.match(webpSources[1].src, /^\/optimized\/images\/small\.webp\./);
    assert.notEqual(jpgSources[0].src, pngSources[0].src);

    const output = (src) => join(publicDir, src.slice(1));
    assert.deepEqual(await readFile(output(webpSources[1].src)), await readFile(webp));
    const rotated = await sharp(output(jpgSources[0].src)).metadata();
    assert.equal(rotated.width, 320);
    assert.equal(rotated.height, 480);
    assert.equal(rotated.orientation, undefined);
    assert.equal((await sharp(output(pngSources[0].src)).metadata()).hasAlpha, true);

    const firstVariant = await readFile(output(jpgSources[0].src));
    await unlink(output(jpgSources[0].src));
    await optimizeImages(publicDir, manifestPath);
    assert.deepEqual(await readFile(output(jpgSources[0].src)), firstVariant);

    await sharp(pixels, { raw: { width: 1200, height: 800, channels: 3 } })
      .negate()
      .jpeg({ quality: 90 })
      .withMetadata({ orientation: 6 })
      .toFile(jpeg);
    await optimizeImages(publicDir, manifestPath);
    const updated = JSON.parse(await readFile(manifestPath, "utf8"));
    assert.notEqual(updated["/images/photo.jpg"].sources[0].src, jpgSources[0].src);
    await assert.rejects(stat(output(jpgSources[0].src)), { code: "ENOENT" });

    const cached = output(updated["/images/photo.jpg"].sources[0].src);
    await writeFile(cached, "not an image");
    await assert.rejects(optimizeImages(publicDir, manifestPath));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
