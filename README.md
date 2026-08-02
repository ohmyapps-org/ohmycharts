# OhMyCharts

> A Scrum burndown calculator. Plan, track, forecast and practice sprint progress entirely in the browser.

OhMyCharts is a single-purpose tool for Scrum teams and agile practitioners: it computes ideal and actual burndown lines for a sprint and tells you, at a glance, whether you are on track. You can enter data manually, derive the total from a story backlog, test your estimation skills in practice sessions, or pull real sprints from GitHub Projects v2. Everything is organized into tracks that persist in `localStorage`, with no backend required.

## Features

- **Four input modes** for the same burndown engine:
  - Manual — configure sprint name, total story points and duration, then log remaining points day by day
  - Stories — build a backlog of stories with Fibonacci-sized points (1, 2, 3, 5, 8, 13); the total is computed for you
  - Practice — get a randomly generated sprint, predict the daily burndown, and receive a score from 0 to 100 with mean absolute error and a label (Excellent, Great, Good, Fair, Keep practicing)
  - GitHub — connect with a GitHub token, browse GitHub Projects v2, and generate per-iteration burndowns straight from your project data
- **Burndown chart** — hand-rolled SVG rendering of the ideal line, actual line, and (for GitHub mode) an expected line forecast using weighted velocity
- **On-track indicator** — live status badge showing "On track" or the exact number of points behind the ideal line
- **GitHub Projects v2 analytics** — iteration status (past, current, future), completed-point statistics, and warnings for unassigned items
- **Tracks** — multiple named tracks with their own config, backlog, daily data and practice results; compare side by side in the Compare view
- **Track stats** — burn rate, entries filled, end variance and practice score per track
- **Local persistence** — tracks live under `ohmy-charts-tracks` and the optional GitHub token under `ohmy-charts-gh-token` in `localStorage`

## Tech stack

- React 19 + TypeScript (strict)
- Vite
- TailwindCSS v4
- React Compiler (enabled)
- Custom SVG chart components (no chart library)
- GitHub Projects v2 GraphQL API (browser-direct, token stored locally)
- OxLint for linting

## Getting started

Requires [Bun](https://bun.sh).

```bash
bun install
bun dev
```

Open [http://localhost:5173](http://localhost:5173).

## Scripts

| Script                 | Description                     |
| ---------------------- | ------------------------------- |
| `bun dev`              | Start the Vite dev server       |
| `bun run build`        | Type-check and build to `dist/` |
| `bun run lint`         | Run OxLint                      |
| `bun run typecheck`    | Run `tsc --noEmit`              |
| `bun run preview`      | Preview the production build    |

---

Part of the OhMy suite: OhMyForms, OhMyDocs, OhMyMail, OhMyGrid, OhMyCharts, OhMyGantt. A family of small, focused web tools with a browser-only philosophy.
