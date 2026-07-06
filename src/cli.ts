import { pathToFileURL } from "node:url";

import { DEFAULT_EXTENSIONS, scanPaths, type FileReport, type LineReport } from "./scan.ts";

export interface Options {
  paths: string[];
  minRatio: number;
  extensions: string[];
  json: boolean;
  limit: number;
  help: boolean;
}

export const USAGE = [
  "usage: plocale <path...> [options]",
  "",
  "  --min-ratio <n>  smallest share a script needs to count (default 0.2)",
  "  --ext <list>     comma separated extensions (default .txt,.md,.prompt)",
  "  --limit <n>      mixed lines printed per file (default 20)",
  "  --json           print the full report as JSON",
  "  -h, --help       show this text",
].join("\n");

function readRatio(raw: string | undefined): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error("min-ratio must be between 0 and 1");
  }
  return value;
}

function readCount(raw: string | undefined): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) throw new Error("limit must be a positive integer");
  return value;
}

function readExtensions(raw: string | undefined): string[] {
  const parts = (raw ?? "").split(",");
  const cleaned = parts
    .map((part) => part.trim().replace(/^\./, ""))
    .filter((part) => part.length > 0);
  if (cleaned.length === 0) throw new Error("ext needs at least one extension");
  return cleaned.map((part) => `.${part}`);
}

export function parseArgs(argv: readonly string[]): Options {
  const options: Options = {
    paths: [],
    minRatio: 0.2,
    extensions: [...DEFAULT_EXTENSIONS],
    json: false,
    limit: 20,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--min-ratio") {
      index += 1;
      options.minRatio = readRatio(argv[index]);
    } else if (arg === "--ext") {
      index += 1;
      options.extensions = readExtensions(argv[index]);
    } else if (arg === "--limit") {
      index += 1;
      options.limit = readCount(argv[index]);
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      options.paths.push(arg);
    }
  }
  return options;
}

export function formatLine(report: LineReport): string {
  const parts = report.shares
    .filter((share) => share.script !== "other")
    .map((share) => `${share.script} ${share.ratio.toFixed(2)}`);
  const snippet = report.text.length > 72 ? `${report.text.slice(0, 69)}...` : report.text;
  return `  ${String(report.line).padStart(4)}  ${parts.join(" ")}  ${snippet}`;
}

export function formatReport(reports: readonly FileReport[], limit: number): string {
  const out: string[] = [];
  let mixedTotal = 0;
  for (const report of reports) {
    if (report.mixed.length === 0) continue;
    mixedTotal += report.mixed.length;
    out.push(report.file);
    for (const line of report.mixed.slice(0, limit)) out.push(formatLine(line));
    if (report.mixed.length > limit) out.push(`  ... ${report.mixed.length - limit} more`);
    out.push("");
  }
  out.push(`${reports.length} files scanned, ${mixedTotal} mixed lines`);
  return out.join("\n");
}

export function formatJson(reports: readonly FileReport[]): string {
  return JSON.stringify({ files: reports }, null, 2);
}

export function main(argv: readonly string[]): number {
  const options = parseArgs(argv);
  if (options.help || options.paths.length === 0) {
    console.log(USAGE);
    return options.help ? 0 : 2;
  }
  const reports = scanPaths(options.paths, options.extensions, options.minRatio);
  console.log(options.json ? formatJson(reports) : formatReport(reports, options.limit));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
