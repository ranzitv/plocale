# plocale

Finds prompt files where two scripts share a line, so you can spot prompts that
quietly mix languages before they reach a model.

## Quick start

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2
```

```
prompts/support.prompt
    12  latin 0.62 han 0.38  Reply in English, then repeat the summary in 中文.
    41  latin 0.55 cyrillic 0.45  Keep the tone friendly, но без смайлов.

3 files scanned, 2 mixed lines
```

Exit code is 0 whether or not anything is mixed; the report is the signal.

## How it works

Every line is split into letters only. Digits, punctuation and symbols are
dropped. Each letter is bucketed by Unicode block, then the buckets become
shares of the line. A line counts as mixed when at least two scripts each hold
a share of `--min-ratio` or more.

Blocks covered: latin, greek, cyrillic, hebrew, arabic, devanagari, thai,
hiragana, katakana, han and hangul. Anything else lands in `other` and never
counts toward the mix.

## Flags

| flag | default | meaning |
| --- | --- | --- |
| `--min-ratio <n>` | `0.2` | smallest share a script needs to count |
| `--ext <list>` | `.txt,.md,.prompt` | comma separated file extensions |
| `--limit <n>` | `20` | mixed lines printed per file |
| `--json` | off | dump the full report as JSON |
| `-h, --help` | | usage text |

Paths can be files or directories; directories are walked recursively and dot
entries are skipped.

## Output

Text mode prints one block per file with mixed lines, then a summary line.
JSON mode keeps the whole report:

```json
{
  "files": [
    {
      "file": "prompts/support.prompt",
      "letters": 412,
      "scripts": { "latin": 300, "han": 112 },
      "lines": 18,
      "mixed": []
    }
  ]
}
```

## Layout

```
src/scripts.ts   script blocks, counting, dominance
src/scan.ts      line splitting, shares, directory walk
src/cli.ts       flags, text and JSON output
tests/           node:test suites
```

## Tests

```sh
node --experimental-strip-types --test tests/
```

## Notes

Threshold tuning is on you: `0.2` catches a stray word, `0.35` catches real
bilingual lines. `other` never triggers a mix, so symbol-only lines stay quiet.
