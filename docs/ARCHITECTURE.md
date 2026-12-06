# Architecture

- **One page app**: `src/app/page.tsx` + hash router (`use-hash-route.ts`) — `#/languages/python`.
- **Content registry**: `src/lib/registry.ts` aggregates `src/content/*/*.ts`, each exporting a `CheatSheet` (`src/lib/types.ts`).
- **Renderer**: `SheetView.tsx` walks `SECTION_DEFS` (20 sections, §8-20 optional).
- **Theming**: CSS custom properties per `data-theme` (black-hole / blueprint / editorial), persisted pre-hydration via inline script (no FOUC).
- **i18n**: `LanguageProvider` + `src/lib/i18n.ts` (9 UI languages, content stays English).
- **Highlighting**: dependency-free tokenizer `src/lib/highlight.tsx` (30+ slugs).

## Adding content
See CONTRIBUTING.md. Validation: `bun scripts/validate-content.ts`.

## v3.0 additions

- **54 sheets** registered: 29 languages, 10 ML/AI (incl. Transformers, LLM Engineering, ML Fundamentals), 3 systems (System Design, Algorithms, MLOps), 12 topics (incl. AI Safety, Cybersecurity, Interview Strategy).
- **Interview data**: §19 arrays with difficulty tags; the hub renders them inline like other sections.
- **Content validation** runs in CI on both PRs and main pushes (`.github/workflows/validate.yml`).
- **Markdown export** (`scripts/export-markdown.ts`) regenerates `cheat-sheets/` (54 sheets + dynamic-count index) — run it whenever content changes and commit the result.
