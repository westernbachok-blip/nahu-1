import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { LESSONS } from "../data";
import { LESSON_ILLUSTRATION_MAP } from "../data/lessonIllustrations";
import { SENTENCE_COMIC_MAP } from "../components/SentenceIllustration";

test("all 76 example sentences map to existing raster comic JPG assets", () => {
  const allExampleIds = LESSONS.flatMap((l) => l.examples.map((ex) => ex.id));
  assert.equal(allExampleIds.length, 76);

  for (const id of allExampleIds) {
    const assetUrl = SENTENCE_COMIC_MAP[id];
    assert.ok(assetUrl, `Missing raster comic path for sentence ${id}`);
    assert.match(assetUrl, /\.jpg$/, `Expected raster .jpg for ${id}, got ${assetUrl}`);

    const diskPath = path.join(process.cwd(), "public", assetUrl.replace(/^\//, ""));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Missing raster comic file on disk for ${id}: ${diskPath}`
    );
  }
});

test("all 12 lessons map to existing raster lesson JPG assets", () => {
  assert.equal(LESSONS.length, 12);

  for (const lesson of LESSONS) {
    const meta = LESSON_ILLUSTRATION_MAP[lesson.id];
    assert.ok(meta, `Missing raster lesson illustration for Lesson ${lesson.id}`);
    assert.match(meta.src, /\.jpg$/, `Expected raster .jpg for Lesson ${lesson.id}`);

    const diskPath = path.join(process.cwd(), "public", meta.src.replace(/^\//, ""));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Missing raster lesson file on disk for Lesson ${lesson.id}: ${diskPath}`
    );
  }
});
