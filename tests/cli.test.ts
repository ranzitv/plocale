import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs } from "../src/cli.ts";

test("defaults stay put with no flags", () => {
  const options = parseArgs(["prompts/"]);
  assert.equal(options.minRatio, 0.2);
  assert.deepEqual(options.extensions, [".txt", ".md", ".prompt"]);
  assert.equal(options.json, false);
  assert.deepEqual(options.paths, ["prompts/"]);
});

test("--min-ratio accepts a fraction", () => {
  const options = parseArgs(["prompts/", "--min-ratio", "0.35"]);
  assert.equal(options.minRatio, 0.35);
});

test("--min-ratio rejects out of range values", () => {
  assert.throws(() => parseArgs(["--min-ratio", "1.5"]), /between 0 and 1/);
});

test("--ext normalises bare extensions", () => {
  const options = parseArgs(["prompts/", "--ext", "txt,md"]);
  assert.deepEqual(options.extensions, [".txt", ".md"]);
});

test("unknown flags throw", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
