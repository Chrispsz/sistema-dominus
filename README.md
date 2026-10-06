# ⚡ SISTEMA DOMINUS — Naruto OL CN

> **[Versão em português](README.pt-BR.md)**

Domination toolkit for the **Chinese Naruto Online** (火影忍者OL, Tencent), built for Brazilian/F2P players:

- **⚡ Module A — Chase Engine (DOMINUS):** an optimizer that sweeps your whole account pool, testing every ninja trio × 3×3 grid positions × 27 talent builds × 5 mains, then ranks formations by (1) effective chases (max chain), (2) crowd control (CC) and (3) F2P viability. Pure-TypeScript graph algorithm mirroring the game's official 追打 (chase) logic.
- **🛰️ Module B — Intelligence Hub (Intel):** real-time CN↔Brasília clocks (fixed −11h), converted weekly event panel, active CDKeys with redemption instructions, WeChat routine, QQ vs WeChat server guide, data-source directory and the 2026 meta report.
- **🔗 Combo simulator** with the exact logic of the community simulator (step-by-step chains).
- **📦 My Account:** mark the ninjas you own (saved in the browser) — it feeds the engine.
- **📖 Database of 248 ninjas + 5 mains + 12 summons** with 100% official data (`hyrzol.qq.com/zlkdatasys` API), translated to PT-BR.
- **🎓 Full guide** covering states, D1–D7 progression, modes and a CN→PT glossary.

## Stack

Next.js 16 (App Router) · strict TypeScript · Tailwind CSS 4 · shadcn/ui · local state (localStorage) · 100% client-side data as static JSON (`src/data/*.json`).

## Run locally

```bash
bun install
bun run dev     # http://localhost:3000
```

## Deploy to Vercel (no database — 100% static + client-side engine)

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

Or via the UI: [vercel.com/new](https://vercel.com/new) → import the repository → **Next.js** framework auto-detected → Deploy. No environment variables, no database.

## Autonomous system (crons/agents) — the site runs itself

The database maintains itself. Pipeline in `scripts/pipeline/` with 6 idempotent, additive agents:

| Agent | Role | What it does |
|---|---|---|
| `sync-official` | feed | admin calendar (exact date + how to obtain), watches the legacy API and summons, saves raw kits of new ninjas |
| `sync-news` | feed | 9 official CN news channels → inbox with PT-BR labels |
| `sync-codes` | feed | hunts 兑换码/口令 redemption codes in the feed (pattern: post-maintenance batch on the WeChat 公众号) |
| `qa-tests` | polish | 11 checks (duplicates, chase graph, dates, consistency) |
| `translate-audit` | polish | CN→PT-BR coverage + conservative auto-fill (always flagged `machineTranslated`) |
| `completeness-scan` | sweep | 143 canonical characters from the franchise vs the game database |

**Retry until done:** every agent gets 3 attempts with per-round backoff; the **watchdog** (12:30 BRT) re-runs any failed agent. Public ledger in `src/data/pipeline_state.json` (visible in the 🤖 Automation tab).

**Cron schedule** (Brasília time):

| Longtask | When (BRT) | Agents |
|---|---|---|
| `feed-manha` | daily 06:30 | sync-official, sync-news, sync-codes |
| `polish-manha` | daily 07:30 | watchdog + qa-tests, translate-audit |
| `feed-noite` | daily 18:30 | sync-official, sync-news, sync-codes |
| `polish-noite` | daily 19:30 | watchdog + qa-browser, qa-tests, translate-audit |
| `varredura` | Sunday 10:00 | completeness-scan (anti-fake missing-character hunt) |

How it runs (all inside the sandbox, no GitHub Actions / Vercel Cron):

- **Native sandbox cron (main engine)**: 5 autonomous longtasks wake the agents at the times above (America/Sao_Paulo), with retry-until-done and handoff via `worklog.md`.
- **UI**: the 🤖 Automation tab shows agent status, coverage, news/codes inbox and a RUN NOW button (`/api/cron/run`).
- **Local**: `bun run pipeline` (one round) / `bun run pipeline:watchdog` (failures only).
- **Auto-commit**: `scripts/git_sync.sh` runs at the end of each round; always commits locally and pushes when `GIT_PUSH_KEY` + `GIT_REPO` exist in `.env` (Vercel redeploys by itself).

## Data sources (the two APIs)

- **Admin station** `hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/{id}.json` — CMS of the official site, always ahead (343 ninjas + `rzsxsj` dates + `hqfs` method). Primary source.
- **Legacy API** `hyrzol.qq.com/zlkdatasys/...` — 2018 simulator, frozen at 255 ninjas; used as a sensor/canary.
- **gicp feeds** `apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&type=iTag&id={channel}` — 9 channels (5683–5688, 18703–18705).
- Full recon of 17 live endpoints: `research/admin_api_recon.json`.

## Structure

```
src/
├── app/                 # App Router (layout + single page with 7 tabs + /api/cron/run)
├── components/nol/      # dominus (Module A), intel (Module B), automation (crons), simulator, roster, database, guide, ui-bits
├── data/                # ninjas.json, leaders.json, pets.json, states.json, intel.json (static JSON)
└── lib/
    ├── nol.ts           # chain engine (mirror of the official combo.js) + scenarios + curated formations
    └── dominus.ts       # permutation engine: 3×3 positions, F2P score, main verdict
```
