# ⚡ SISTEMA DOMINUS — Naruto OL CN

Ferramenta de domínio do **Naruto Online chinês** (火影忍者OL, Tencent) para jogadores brasileiros/F2P:

- **⚡ Módulo A — Chase Engine (DOMINUS):** otimizador que varre todo o pool da conta, testa todas as triplas de ninjas × posições do grid 3×3 × 27 builds de talento × 5 mains e ranqueia as formações por: (1) chases efetivos (cadeia máxima), (2) controle de grupo (CC) e (3) viabilidade F2P. Algoritmo de grafo em TypeScript puro, espelhando a lógica oficial de 追打 do jogo.
- **🛰️ Módulo B — Central de Inteligência (Intel):** relógios CN↔Brasília em tempo real (−11h fixo), painel de eventos semanais convertido, CDKeys ativas com instruções de resgate, rotina WeChat, guia de servidores QQ vs WeChat, diretório de fontes de dados e relatório do meta 2026.
- **🔗 Simulador de combos** com a lógica exata do simulador da comunidade (cadeias passo a passo).
- **📦 Minha Conta:** marque os ninjas que possui (salvo no navegador) — alimenta o engine.
- **📖 Banco de 248 ninjas + 5 mains + 12 invocações** com dados 100% oficiais (API `hyrzol.qq.com/zlkdatasys`), traduzidos PT-BR.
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

## Atualizar o banco de dados do jogo

As fontes oficiais continuam vivas — para puxar ninjas novos:

1. Lista completa: `https://hyrzol.qq.com/zlkdatasys/ninja_form_list_jp/list.json`
2. Detalhe por ID: `https://hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/{id}.json`
3. Rode `python3 scripts/build_dataset.py` (reprocessa e traduz) e recoloque os JSONs em `src/data/`.

Novos CDKeys saem toda quinta-feira pós-manutenção no [canal oficial de notícias](https://hyrzol.qq.com/gicp/news/262/18721916.html) e na conta oficial do WeChat (火影忍者OL) — atualize `src/data/intel.json`.

## Estrutura

```
src/
├── app/                 # App Router (layout + página única com 6 abas)
├── components/nol/      # dominus (Módulo A), intel (Módulo B), simulator, roster, database, guide, ui-bits
├── data/                # ninjas.json, leaders.json, pets.json, states.json, intel.json (JSON estático)
└── lib/
    ├── nol.ts           # motor de cadeias (espelho do combo.js oficial) + cenários + formações curadas
    └── dominus.ts       # engine de permutações: posições 3×3, score F2P, veredito de main
```
