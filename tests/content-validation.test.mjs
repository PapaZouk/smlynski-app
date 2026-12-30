import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { formatDate } from "../src/lib/format.ts";
import { compareProjectDates, projectDate } from "../src/lib/projects.ts";

test("estimated months render without a fabricated day and sort with other dates", () => {
  const projects = [
    { slug: "undated" },
    { slug: "estimated", estimatedAt: "2026-10" },
    { slug: "photo", photographedAt: "2025-12-04" },
    { slug: "completed", completedAt: "2024-06-11" },
  ];
  assert.equal(formatDate("2026-10"), "październik 2026");
  assert.equal(formatDate("2024-06-11"), "11 czerwca 2024");
  assert.equal(projectDate(projects[1]).label, "Data orientacyjna");
  assert.deepEqual(
    projects.sort(compareProjectDates).map((project) => project.slug),
    ["estimated", "photo", "completed", "undated"],
  );
});

test("content validation accepts anonymous reviews and rejects invalid estimated months", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "smlynski-content-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const scripts = join(root, "scripts");
  const content = join(root, "src", "content");
  await mkdir(scripts, { recursive: true });
  await mkdir(content, { recursive: true });
  await copyFile(
    fileURLToPath(new URL("../scripts/check-content.mjs", import.meta.url)),
    join(scripts, "check-content.mjs"),
  );
  await writeFile(join(content, "offers.ts"), "export const offers = [];\n");
  await writeFile(
    join(content, "feedbacks.ts"),
    'export const feedbacks = [{ id: "review", message: "Opinia" }];\n',
  );
  await writeFile(
    join(content, "site.ts"),
    'export const siteConfig = { siteUrl: "https://example.com", nav: [], contact: { email: "a@example.com", phone: "+48" } };\n',
  );

  const validate = async (estimatedAt) => {
    const project = {
      slug: "example",
      title: "Example",
      summary: "Example",
      location: "Example",
      details: ["Example"],
      images: [],
      estimatedAt,
    };
    await writeFile(
      join(content, "projects.ts"),
      `export const projects = ${JSON.stringify([project])};\n`,
    );
    return spawnSync(
      process.execPath,
      [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        join(scripts, "check-content.mjs"),
      ],
      { encoding: "utf8" },
    );
  };

  const valid = await validate("2000-10");
  assert.equal(valid.status, 0, valid.stderr);
  for (const month of ["2000-1", "2000-13", "9999-12", null]) {
    const result = await validate(month);
    assert.equal(result.status, 1, `Expected rejection for ${month}: ${result.stderr}`);
    assert.match(result.stderr, /estimatedAt/);
  }
});
