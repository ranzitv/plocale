import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";

import { countScripts, dominantScript, type ScriptName } from "./scripts.ts";

export const DEFAULT_EXTENSIONS: readonly string[] = [".txt", ".md", ".prompt"];

export interface ScriptShare {
  script: ScriptName;
  count: number;
  ratio: number;
}

export interface LineReport {
  file: string;
  line: number;
  text: string;
  shares: ScriptShare[];
  dominant: ScriptName | null;
}

export interface FileReport {
  file: string;
  letters: number;
  scripts: Record<string, number>;
  lines: number;
  mixed: LineReport[];
}

export function splitLines(text: string): string[] {
  return text.replace(/\r\n/g, "\n").split("\n");
}

export function sharesOf(text: string): ScriptShare[] {
  const counts = countScripts(text);
  let total = 0;
  for (const value of counts.values()) total += value;
  const shares: ScriptShare[] = [];
  for (const [script, count] of counts) {
    shares.push({ script, count, ratio: total === 0 ? 0 : count / total });
  }
  shares.sort((left, right) => right.count - left.count);
  return shares;
}

export function isMixed(shares: ScriptShare[], minRatio: number): boolean {
  const strong = shares.filter((share) => share.script !== "other" && share.ratio >= minRatio);
  return strong.length >= 2;
}

export function analyzeLine(
  file: string,
  line: number,
  text: string,
  minRatio: number,
): LineReport | null {
  const shares = sharesOf(text);
  if (!isMixed(shares, minRatio)) return null;
  return { file, line, text: text.trim(), shares, dominant: dominantScript(text) };
}

export function analyzeText(file: string, text: string, minRatio: number): FileReport {
  const lines = splitLines(text);
  const report: FileReport = { file, letters: 0, scripts: {}, lines: lines.length, mixed: [] };
  lines.forEach((raw, index) => {
    for (const [script, count] of countScripts(raw)) {
      report.letters += count;
      report.scripts[script] = (report.scripts[script] ?? 0) + count;
    }
    const hit = analyzeLine(file, index + 1, raw, minRatio);
    if (hit) report.mixed.push(hit);
  });
  return report;
}

export function collectFiles(root: string, extensions: readonly string[]): string[] {
  const stats = statSync(root);
  if (stats.isFile()) return [root];
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && extensions.includes(extname(entry.name))) {
        found.push(full);
      }
    }
  };
  walk(root);
  found.sort();
  return found;
}

export function scanPaths(
  paths: readonly string[],
  extensions: readonly string[],
  minRatio: number,
): FileReport[] {
  const reports: FileReport[] = [];
  for (const path of paths) {
    for (const file of collectFiles(resolve(path), extensions)) {
      reports.push(analyzeText(file, readFileSync(file, "utf8"), minRatio));
    }
  }
  return reports;
}
