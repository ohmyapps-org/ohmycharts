# OhMyCharts — Claude Code Instructions

## Stack

- Runtime: Bun (never Node/npm/npx)
- Language: TypeScript strict mode (never plain JS)
- Frontend: React 19, Vite, TailwindCSS v4
- Linting: OxLint (via `bun run lint`)
- React Compiler enabled in Babel config

## Commands

- Install: `bun install`
- Dev: `bun dev`
- Build: `bun run build`
- Lint: `bun run lint`
- Typecheck: `bun run typecheck`

## Code Style

- Functional React components only
- Prefer explicit types over inference for public APIs
- No `any`. Use `unknown` and narrow properly.
- Never add unnecessary comments
- Errors are values — prefer explicit handling over try/catch sprawl

## Verification

Always run after touching code:

1. `bun run typecheck`
2. `bun run lint`

## Commit Style

Conventional commits: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`
Imperative mood, no emojis.
