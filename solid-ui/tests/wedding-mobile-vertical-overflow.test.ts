import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const components = path.resolve(import.meta.dirname, "../src/components");

function weddingComponentFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return weddingComponentFiles(absolute);
    if (!entry.name.startsWith("Wedding") || !entry.name.endsWith(".tsx")) return [];
    return [absolute];
  });
}

test("wedding phone views use vertical reflow instead of horizontal scrollers", () => {
  const offenders = weddingComponentFiles(components).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return source.match(/(?<!:)overflow-x-(?:auto|scroll)/g)?.map((token) => `${path.basename(file)}: ${token}`) ?? [];
  });

  assert.deepEqual(offenders, []);
});

test("the wedding mobile shell clips lateral page movement and evidence tables reflow", () => {
  const shell = readFileSync(path.join(components, "WeddingMobilePage.tsx"), "utf8");
  const styles = readFileSync(path.resolve(import.meta.dirname, "../src/index.css"), "utf8");

  assert.match(shell, /overflow-x-clip/);
  assert.match(shell, /overscroll-x-none/);
  assert.match(styles, /\.wedding-responsive-table td::before/);
  assert.match(styles, /content: attr\(data-mobile-label\)/);
});
