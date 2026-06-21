export type ScriptName =
  | "latin"
  | "cyrillic"
  | "greek"
  | "han"
  | "hiragana"
  | "katakana"
  | "hangul"
  | "arabic"
  | "hebrew"
  | "devanagari"
  | "thai"
  | "other";

export interface ScriptRange {
  name: ScriptName;
  from: number;
  to: number;
}

export const SCRIPT_RANGES: readonly ScriptRange[] = [
  { name: "latin", from: 0x0041, to: 0x024f },
  { name: "greek", from: 0x0370, to: 0x03ff },
  { name: "cyrillic", from: 0x0400, to: 0x04ff },
  { name: "hebrew", from: 0x0590, to: 0x05ff },
  { name: "arabic", from: 0x0600, to: 0x06ff },
  { name: "devanagari", from: 0x0900, to: 0x097f },
  { name: "thai", from: 0x0e00, to: 0x0e7f },
  { name: "hiragana", from: 0x3040, to: 0x309f },
  { name: "katakana", from: 0x30a0, to: 0x30ff },
  { name: "han", from: 0x4e00, to: 0x9fff },
  { name: "hangul", from: 0xac00, to: 0xd7af },
];

const LETTER = /^\p{L}$/u;

export function isLetter(char: string): boolean {
  return LETTER.test(char);
}

export function scriptOfCodePoint(codePoint: number): ScriptName {
  for (const range of SCRIPT_RANGES) {
    if (codePoint >= range.from && codePoint <= range.to) return range.name;
  }
  return "other";
}

export function countScripts(text: string): Map<ScriptName, number> {
  const counts = new Map<ScriptName, number>();
  for (const char of text) {
    if (!isLetter(char)) continue;
    const name = scriptOfCodePoint(char.codePointAt(0) ?? 0);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

export function dominantScript(text: string): ScriptName | null {
  let best: ScriptName | null = null;
  let bestCount = 0;
  for (const [script, count] of countScripts(text)) {
    if (script === "other") continue;
    if (count > bestCount) {
      best = script;
      bestCount = count;
    }
  }
  return best;
}
