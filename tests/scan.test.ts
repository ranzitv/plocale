import assert from "node:assert/strict";
import test from "node:test";

import { analyzeText, isMixed, sharesOf } from "../src/scan.ts";
import { countScripts, dominantScript } from "../src/scripts.ts";

test("counts latin and han letters separately", () => {
  const counts = countScripts("hello 世界");
  assert.equal(counts.get("latin"), 5);
  assert.equal(counts.get("han"), 2);
});

test("digits and punctuation are ignored", () => {
  const counts = countScripts("42 !!! ???");
  assert.equal(counts.size, 0);
});

test("dominant script follows the letter count", () => {
  assert.equal(dominantScript("привет hello"), "cyrillic");
  assert.equal(dominantScript("12345"), null);
});

test("shares add up to one", () => {
  const shares = sharesOf("abc 世界");
  const total = shares.reduce((sum, share) => sum + share.ratio, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
});

test("mixed detection respects the ratio floor", () => {
  const shares = sharesOf("abcdefghij 世界");
  assert.equal(isMixed(shares, 0.2), false);
  assert.equal(isMixed(shares, 0.1), true);
});

test("analyzeText reports line numbers", () => {
  const report = analyzeText("prompts/a.txt", "plain english\nhello 世界你好\n", 0.2);
  assert.equal(report.lines, 3);
  assert.equal(report.mixed.length, 1);
  assert.equal(report.mixed[0]?.line, 2);
});
