# Release process

1. Content refreshes: edit sheets, set lastUpdated, update CHANGELOG.
2. Verify: npx tsc --noEmit && bun run lint && bun run build.
3. Commit per change, push one by one.
4. Vercel deploys main automatically (vercel.json present).

## v3.0 release checklist (Dec 2026)

1. Content complete: all sheets pass `bun scripts/validate-content.ts` (54 sheets, 0 problems).
2. `npx tsc --noEmit && bun run lint && bunx next build` all green locally.
3. Version bump in `package.json`; CHANGELOG entry added.
4. `bun scripts/export-markdown.ts cheat-sheets` regenerated and committed.
5. GitHub Actions: CI (quality) + CodeQL (analyze) + content validation all green on main.
6. Deploy: Vercel auto-deploys from main; smoke-check the hub and one sheet page.
