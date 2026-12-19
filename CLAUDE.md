# tonepeek

VS Code extension for audio preview: a custom readonly editor backed by a webview. Single package, pnpm.

- `src/` — extension host. `node/` (Desktop, Remote: ffmpeg, `afconvert` on macOS) and `web/` (browser) both call `register-audio-editor.ts`. `provider/` holds the editor, its HTML and the playback session, `waveform/` pure analysis shared with the webview.
- `webview/` — UI in plain TypeScript and CSS, no framework.
- `test/integration/` — playback in a real VS Code window, needs ffmpeg. CI runs it on Linux and Windows.

## Product

- Zero runtime dependencies; new dependency → ask first. `.vsix` under 100 KB, hard limit 150 KB.
- Runs on Desktop, Remote and Web: Node APIs only in `src/node/`.
- Colors only from `--vscode-*` variables.
- English only for now, through native VS Code l10n: manifest strings in `package.nls.json`, runtime strings as `l10n.t("…")` in the host, then `pnpm l10n:export`. The webview gets its strings from the host in the HTML.

## Code

- No comments. Files 100–200 lines, refactor at 300; functions under 50. One responsibility per unit, no logic written twice.
- kebab-case files, one main export per file, named after it. Role suffixes: `.parser`, `.types`, `.test`, `.fixture`. Names state the role, never `Helper`, `Utils`, `Manager`, `Common`.
- No `any`, no non-null `!`, explicit return types, no empty `catch`.

## Tests

- TDD: failing test first; a bug fix starts with a test that reproduces it.
- Vitest, next to the source. `vscode` can't be imported there: keep logic pure and the `vscode` glue thin.
- `describe` = unit, `it` = one behavior, Arrange / Act / Assert. Cover edge cases and errors, mock only boundaries, no snapshots, no real network. Data from `build<Noun>()` in `<noun>.fixture.ts`.

## Versions

Tools here are newer than your training data (pnpm 12, TypeScript 6, ESLint 10, Vitest 5): read the installed `.d.ts` before changing config or using an API. TypeScript stays on 6.0 until `typescript-eslint` supports 7. pnpm blocks install scripts and releases younger than a day: approve scripts in `allowBuilds`, never add `minimumReleaseAgeExclude`.

## After every change

```bash
pnpm format && pnpm check
```

Playback changes: also `pnpm test:integration`. Package changes: also `pnpm package && pnpm size:check`.

## Git

- Commit, push and release only when the user asks. Never `--no-verify`, never rewrite pushed `main` or tags.
- Work on `main`, larger changes on a short `<type>/<name>` branch. Linear history: rebase, squash merge.
- Conventional Commits in English, header ≤ 50 chars: `feat` (user-visible), `fix`, `refactor`, `chore` (never user-visible). No co-author or attribution.
- Release: `pnpm release` (first time with `--first-release`) writes the changelog and tags; pushing the tag runs `release.yml`.
