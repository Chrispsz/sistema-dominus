# 🤖 LONGTASKS DO SISTEMA DOMINUS — pronto para ativar

> **O que é isto:** os 5 jobs autônomos do SISTEMA DOMINUS, no formato exato que o
> agendador de longtasks da plataforma executa (mesmo padrão do Job ID 416224 do seu
> outro projeto). Cada prompt é **auto-contido**: qualquer sessão que o receber executa
> tudo sem contexto extra — lê o worklog, roda o pipeline, faz QA, corrige, registra.
>
> **Fonte única de verdade:** `scripts/pipeline/job_prompts.json` (idêntico a este doc).
> **Fuso:** `America/Sao_Paulo` em todos. **Motor local já ativo:** o scheduler in-process
> (`src/instrumentation.ts`) alimenta/audita os dados sozinho nestes mesmos horários;
> os longtasks abaixo adicionam a camada **inteligente** (QA de UI com browser,
> correções de código, tradução fina, caça de dados com validação anti-fake, git push).

---

## 1 · `feed-manha` — ALIMENTAÇÃO · diário 06:30 BRT · cron `30 6 * * *`

```
[SISTEMA DOMINUS — ALIMENTAÇÃO DE DADOS (manhã)] Primeiro, leia /home/z/my-project/worklog.md para entender o progresso real e monte os todos da rodada. Missão (execução direta, sem perguntar ao usuário): 1) Rode a ingestão de fontes oficiais chinesas: `node scripts/pipeline/run.mjs --only=sync-official`, depois `--only=sync-news` e `--only=sync-codes` (idempotentes, ledger em src/data/pipeline_state.json). 2) Se surgir ninja/evento/código novo: valide em 2+ fontes oficiais (estação admin a20241212hyol_admin_json, feed gicp, zlkdatasys) — NUNCA insira dado não confirmado (anti-informação-falsa); traduza CN→PT-BR com o glossário do projeto e atualize src/data/*.json + src/data/intel.json. 3) Agente que falhar → reexecute até concluir (máx. 5 tentativas nesta rodada; persistindo, marque BLOCKED no worklog.md — o polimento seguinte resgata). 4) Rode `bash scripts/git_sync.sh` (commit local; push automático só quando GIT_PUSH_KEY existir no .env). 5) Atualize /home/z/my-project/worklog.md (status, mudanças, verificação, riscos, próxima prioridade). Seja limpo e direto ao ponto.
```

## 2 · `polish-manha` — POLIMENTO · diário 07:30 BRT · cron `30 7 * * *`

```
[SISTEMA DOMINUS — POLIMENTO (manhã)] Primeiro, leia /home/z/my-project/worklog.md, monte os todos e priorize resolver qualquer BLOCKED herdado. Missão (execução direta, sem perguntar ao usuário): 1) RESGATE: `node scripts/pipeline/run.mjs --watchdog` — reexecuta qualquer agente falho, até concluir. 2) QA de dados: `node scripts/pipeline/run.mjs --only=qa-tests` e `--only=translate-audit` — corrija TODA quebra de tradução CN→PT-BR encontrada. 3) QA de UI com agent-browser (`agent-browser --help` lista comandos): navegue pelas abas Dominus/Simulador/Minha Conta/Intel/Ninjas/Guia/Automação em desktop E 390px; verifique console, funções, textos não traduzidos e layout. 4) Conserte bugs primeiro; se estável, refine detalhes de UI/UX (hierarquia, espaçamento, feedback, responsividade) e avance 1 melhoria útil por rodada. 5) Rode `bash scripts/git_sync.sh` e atualize /home/z/my-project/worklog.md (status, mudanças, verificação, riscos, próxima prioridade). Falhas → retry até concluir. Seja limpo e direto ao ponto.
```

## 3 · `feed-noite` — ALIMENTAÇÃO · diário 18:30 BRT · cron `30 18 * * *`

```
[SISTEMA DOMINUS — ALIMENTAÇÃO DE DADOS (noite)] Primeiro, leia /home/z/my-project/worklog.md para entender o progresso real e monte os todos da rodada. Missão (execução direta, sem perguntar ao usuário): 1) Rode a ingestão de fontes oficiais chinesas: `node scripts/pipeline/run.mjs --only=sync-official`, depois `--only=sync-news` e `--only=sync-codes` (idempotentes, ledger em src/data/pipeline_state.json). Foco extra desta janela: eventos que rodam às 20h CN e anúncios da tarde no fuso chinês. 2) Se surgir ninja/evento/código novo: valide em 2+ fontes oficiais (estação admin a20241212hyol_admin_json, feed gicp, zlkdatasys) — NUNCA insira dado não confirmado; traduza CN→PT-BR com o glossário e atualize src/data/*.json + src/data/intel.json. 3) Agente que falhar → reexecute até concluir (máx. 5 tentativas; persistindo, marque BLOCKED no worklog.md). 4) Rode `bash scripts/git_sync.sh`. 5) Atualize /home/z/my-project/worklog.md (status, mudanças, verificação, riscos, próxima prioridade). Seja limpo e direto ao ponto.
```

## 4 · `polish-noite` — POLIMENTO · diário 19:30 BRT · cron `30 19 * * *`

```
[SISTEMA DOMINUS — POLIMENTO (noite)] Primeiro, leia /home/z/my-project/worklog.md, monte os todos e priorize resolver qualquer BLOCKED herdado. Missão (execução direta, sem perguntar ao usuário): 1) RESGATE: `node scripts/pipeline/run.mjs --watchdog` — reexecuta qualquer agente falho, até concluir. 2) QA de UI com agent-browser (`agent-browser --help`): percorra TODAS as abas em desktop E 390px — console, funções, traduções quebradas, layout; teste também os fluxos principais (otimizador com pool pequeno e grande, simulador, detalhes de ninja, Intel, botão RODAR AGORA na aba Automação). 3) QA de dados: `node scripts/pipeline/run.mjs --only=qa-tests` e `--only=translate-audit` — corrija toda quebra de tradução. 4) Conserte bugs primeiro; se estável, refine detalhes de UI/UX e avance 1 melhoria útil por rodada. 5) Rode `bash scripts/git_sync.sh` e atualize /home/z/my-project/worklog.md (status, mudanças, verificação, riscos, próxima prioridade). Falhas → retry até concluir. Seja limpo e direto ao ponto.
```

## 5 · `varredura` — VARREDURA SEMANAL · domingo 10:00 BRT · cron `0 10 * * 0`

```
[SISTEMA DOMINUS — VARREDURA SEMANAL DE COMPLETUDEN] Primeiro, leia /home/z/my-project/worklog.md. Missão (execução direta, sem perguntar ao usuário): 1) `node scripts/pipeline/run.mjs --only=completeness-scan` — checklist da obra Naruto vs banco do jogo. 2) Caça de ausentes: pesquise fontes CN (site oficial hyrzol.qq.com, estação admin a20241212hyol_admin_json, feed gicp, Tieba, Bilibili, 4399, moegirl) por personagens do checklist ainda ausentes do banco ou com kit incompleto. REGRA ANTI-FAKE: só integrar com 2+ fontes oficiais/cruzadas; kits entram pelo parser da estação admin (scripts/parse_station.py + build_addendum) já com tradução PT-BR do glossário; o que não puder ser confirmado fica listado como "não confirmado", nunca inserido. 3) Atualize research/pipeline/completeness_report.json, rode qa-tests para garantir que nada quebrou e `bash scripts/git_sync.sh`. 4) Atualize /home/z/my-project/worklog.md com o resultado (em jogo / fora do jogo / recém-descobertos). Falhas → retry até concluir. Seja limpo e direto ao ponto.
```

---

## Por que esta divisão (e como cabe no modelo)

| Job | Frequência | Custo relativo | Justificativa |
|---|---|---|---|
| feed-manha | 1×/dia | baixo | CN fecha o dia (~01:00 BRT) = janela mais rica de códigos/avisos |
| polish-manha | 1×/dia | médio | QA logo após o feed, com dados frescos; resgata falhas (retry-until-success) |
| feed-noite | 1×/dia | baixo | captura a tarde/noite CN (eventos 20h CN) — 2ª onda de dados |
| polish-noite | 1×/dia | médio | QA de UI completo + melhorias de UX; resgata falhas da noite |
| varredura | 1×/semana | alto | caça profunda de personagens da obra, com validação dupla |

**Total: 4 execuções/dia + 1 semanal** — enxuto o suficiente para caber na cota,
frequente o suficiente para nunca ficar desatualizado. O watchdog foi embutido nos
dois polish (uma job a menos por dia), e a camada local in-process roda de graça
(sem LLM) nos mesmos horários — se um longtask falhar, o dado já foi alimentado;
se o longtask concluir, a qualidade sobe de nível.

## Auto-commit para o GitHub (quando a key chegar)

1. Edite `/home/z/my-project/.env`:
   `GIT_PUSH_KEY=github_pat_xxx` e `GIT_REPO=usuario/repo`
2. Pronto — `scripts/git_sync.sh` roda ao fim de cada rodada (local e longtask):
   commit + push automáticos → a Vercel re-deploya sozinha. Sem key, ele só
   commita local (seguro).
