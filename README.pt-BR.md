# ⚡ SISTEMA DOMINUS — Naruto OL CN

Ferramenta de domínio do **Naruto Online chinês** (火影忍者OL, Tencent) para jogadores brasileiros/F2P:

- **⚡ Módulo A — Chase Engine (DOMINUS):** otimizador que varre todo o pool da conta, testa todas as triplas de ninjas × posições do grid 3×3 × 27 builds de talento × 5 mains e ranqueia as formações por: (1) chases efetivos (cadeia máxima), (2) controle de grupo (CC) e (3) viabilidade F2P. Algoritmo de grafo em TypeScript puro, espelhando a lógica oficial de 追打 do jogo.
- **🛰️ Módulo B — Central de Inteligência (Intel):** relógios CN↔Brasília em tempo real (−11h fixo), painel de eventos semanais convertido, CDKeys ativas com instruções de resgate, rotina WeChat, guia de servidores QQ vs WeChat, diretório de fontes de dados e relatório do meta 2026.
- **🔗 Simulador de combos** com a lógica exata do simulador da comunidade (cadeias passo a passo).
- **📦 Minha Conta:** marque os ninjas que possui (salvo no navegador) — alimenta o engine.
- **📖 Banco de 352 ninjas + 5 mains + 12 invocações** com dados 100% oficiais (estação admin + API antiga `hyrzol.qq.com/zlkdatasys`), traduzidos PT-BR.
- **🎓 Guia completo** de estados, progressão D1–D7, modos e glossário CN→PT.

## Stack

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS 4 · shadcn/ui · estado local (localStorage) · dados 100% client-side em JSON estático (`src/data/*.json`).

## Rodar localmente

```bash
bun install
bun run dev     # http://localhost:3000
```

## Deploy na Vercel (sem banco de dados, 100% estático + engine client-side)

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # produção
```

Ou pela UI: [vercel.com/new](https://vercel.com/new) → importe o repositório → framework **Next.js** detectado automaticamente → Deploy. Não requer variáveis de ambiente nem banco.

## Sistema autônomo (crons/agents) — o site tem vida própria

O banco se mantém sozinho. Pipeline em `scripts/pipeline/` com 13 agentes idempotentes e aditivos:

| Agente | Papel | Faz |
|---|---|---|
| `sync-official` | alimentação | calendário admin (data exata + como obter), vigia API antiga e invocações, salva kit bruto de ninjas novos |
| `sync-news` | alimentação | 9 canais oficiais de notícias CN → inbox com rótulos PT-BR |
| `sync-codes` | alimentação | caça 兑换码/口令 no feed (padrão: lote pós-manutenção no WeChat 公众号) |
| `qa-tests` | polimento | 11 verificações (duplicatas, grafo de chases, datas, consistência) |
| `translate-audit` | polimento | cobertura CN→PT-BR + autopreenchimento conservador (sempre marcado `machineTranslated`) |
| `completeness-scan` | varredura | 143 personagens canônicos da obra vs banco do jogo |
| `proof-engine` | prova | prova mecânica: motor ≡ referência independente (R1–R10b) em todo o espaço enumerado — 0 falhas exigido a cada ciclo |
| `selftask-uiux` | auto-aprimoramento | fotos×elemento dos mains, aliases órfãos, AUTOFIX de vagas nas comps, CDN de imagens, textos-parede |
| `selftask-audit` | auto-aprimoramento | auditoria de verdade: SEM CLONE, integridade do banco, determinismo do engine, tetos 5/10 turnos |
| `selftask-train` | auto-aprimoramento | matriz quântica (pools × níveis × modos × 12 cenários) medindo campeões reais → `selftrain.json` |
| `selftask-detox` | polimento UI | caça à poluição: fontes <10px, cores fora da paleta, textos-parede (codemods de string exata com gate tsc) |
| `selftask-redesign` | polimento UI | redesign minimalista: efeitos cyberpunk fora, paleta restrita a 8 famílias de cor |
| `selftask-polish` | caça-erros | tsc 0 erros, chaves localStorage vs allowlist, âncoras órfãs, falhas consecutivas, carimbo BRT do git |

**Retry até concluir**: cada agente tem 3 tentativas com backoff por rodada; o **watchdog** re-executa qualquer agente que falhou. Pulado ≠ falha: quando o host não tem a capacidade (ex.: sem runtime bun), o agente é registrado como `pulado` com o motivo nomeado e zero falhas consecutivas — instalar a capacidade restaura a execução real. Ledger público em `src/data/pipeline_state.json` (visível na aba 🤖 Automação).

**Divisão dos crons** — o motor de produção é o GitHub Actions (`.github/workflows/dominus-cron.yml`, horário de Brasília):

| Fogo | Quando (BRT) | Agentes |
|---|---|---|
| feed | diário 06:30 + 18:30 | sync-official, sync-news, sync-codes |
| polish | diário 07:10 | qa-tests, translate-audit |
| watchdog | diário 12:30 | re-executa só os que falharam |
| varredura | domingo 10:00 | completeness-scan |
| selftask ciclo | a cada 30 min (laço vivo) | proof-engine + selftask-uiux/audit/train (+ detox/redesign/polish em campanhas) |

Como roda:

- **GitHub Actions (autonomia de produção)**: `dominus-cron.yml` — checkout → `oven-sh/setup-bun@v2` → `bun install` → `bun run pipeline` → commita e pusha `src/data`, `src/components`, `src/app` e `research/pipeline` com o `GITHUB_TOKEN` automático (`contents: write`) → a Vercel re-deploya sozinha. O pipeline nunca roda na Vercel serverless (guard `VERCEL=1`); o runner é o único executor de produção.
- **Worker longtask do sandbox (enquanto uma sessão vive)**: `worker_core.mjs` — laço vivo que dispara o ciclo selftask a cada 30 min, com retry até concluir e handoff via `worklog.md`.
- **UI**: aba 🤖 Automação mostra status dos agentes, cobertura, inbox de notícias/códigos e tem botão RODAR AGORA (`/api/cron/run`). Agentes pulados mostram badge sky `~ pulado` com o motivo no tooltip.
- **Local**: `bun run pipeline` (uma rodada) / `bun run pipeline:watchdog` (só falhas).
- **Auto-commit**: no runner do Actions o workflow faz push ao fim da rodada; localmente o `scripts/git_sync.sh` commita e pusha quando `GIT_PUSH_KEY` + `GIT_REPO` existirem no `.env` (Vercel re-deploya sozinha).

## Fontes de dados (as duas APIs)

- **Estação admin** `hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/{id}.json` — CMS do site oficial, sempre à frente da API antiga (+ datas `rzsxsj` + método `hqfs`). Fonte primária.
- **API antiga** `hyrzol.qq.com/zlkdatasys/...` — simulador de 2018, congelada em 255 ninjas; usada como sensor/canário.
- **Feeds gicp** `apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&type=iTag&id={canal}` — 9 canais (5683–5688, 18703–18705).
- Recon completo de 17 endpoints vivos: `research/admin_api_recon.json`.

## Estrutura

```
src/
├── app/                 # App Router (layout + página única com 7 abas + /api/cron/run)
├── components/nol/      # dominus (Módulo A), intel (Módulo B), automation (crons), simulator, roster, database, guide, ui-bits
├── data/                # ninjas.json, leaders.json, pets.json, states.json, intel.json (JSON estático)
└── lib/
    ├── nol.ts           # motor de cadeias (espelho do combo.js oficial) + cenários + formações curadas
    └── dominus.ts       # engine de permutações: posições 3×3, score F2P, veredito de main
```
