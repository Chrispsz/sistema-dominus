# Worklog

---
Task ID: 1
Agent: main (Super Z)
Task: Pesquisa profunda do Naruto OL (火影忍者OL手游 / 忍者新世代) e do simulador da comunidade

Work Log:
- Baixado simulador da comunidade: https://www.yxhhdl.com/hyrzol/naruto/moniqi.php (app Vue 2, grade 3x3, líder no centro pos[4])
- Extraído código-fonte: app.js, combo.js, get_format.js, view.js, search_drag.js, filters.js (CDN game.gtimg.cn/images/hyrzol/cp/a20181229mnq/)
- APIs oficiais de dados descobertas:
  - Lista de ninjas: https://hyrzol.qq.com/zlkdatasys/ninja_form_list_jp/list.json (255 ninjas, JSONP getFormList)
  - Detalhe ninja: https://hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/{ingame_id}.json
  - Pets/通灵兽: https://hyrzol.qq.com/zlkdatasys/tls_list/list.json (12 pets)
- Lógica de combos (combo.js) decodificada: cadeias de 奥义 (mystic) e 普攻 (normal) → 追打 (chases) casam estado causado com estado-gatilho; attack_times limita usos por rodada; max combo = maior cadeia
- Estados: 30000053=倒地(derrubada), 30000054=小浮空(flutuação baixa), 30000055=大浮空(flutuação alta), 30000056=击退(repulsão); efeitos: 40000101=点燃(ignição), 40000102=中毒(veneno), 40000201=目盲(cegueira), 40000202=麻痹(paralisia), 40000203=封穴(selo de chakra), 40000204=睡眠(sono), 40000205=定身(imobilização), 40000206=混乱(confusão), 40000301=标记(marca), 40000302=虚弱(fraqueza), 40000303=减速(lentidão)
- Elementos (property): 101=Água, 102=Fogo, 103=Vento, 104=Raio, 105=Terra
- Líderes: 14001101=疾风舞者 Vento (id62), 14001201=黑夜之刃 Raio (id63), 14001301=碧蓝之牙 Água (id64), 14001401=红莲之瞳 Fogo (id65), 14001501=赤色岩拳 Terra (id66); cada um com 3 místicos, 3 normais, 3 chases, 6 passivas (escolhe 2)
- Imagens: https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/{id}/avatar.png e painting-3.png
- Grades: SS=63, S=104, A=63, B=20; available_simulator=1 em 251
- O jogo segue ativo (2026), renomeado para 《火影忍者：忍者新世代》; site oficial com 阵容模拟器
- Meta/pesquisas: guias 4399 (土主普攻流, 水主群毒点燃, 雷主快攻), 忍考90-94 (土主+伊鲁卡+鸣人+阿斯玛), 角都 (勘九郎+风主+香燐+角都), clássicos (再不斩+白+雷主; 手鞠 AoE 风主)
- Arquivos salvos em /home/z/my-project/research/ (ninja_list_clean.json, tls_list_clean.json, JS decodificados u_*.json)

Stage Summary:
- Dados completos oficiais obtidos (255 ninjas + 5 líderes + 12 pets) com skills, chases, gatilhos, efeitos, grades, tags e stats
- Lógica exata do simulador da comunidade replicável; pronto para construir o app próprio estendido (recomendador de formações por cenário com pool da conta)

---
Task ID: 2
Agent: main (Super Z)
Task: Construir o app "Naruto OL — Central do Ninja" (simulador de combos + recomendador de formações)

Work Log:
- Construído dataset: scripts/build_dataset.py → src/data/{ninjas,leaders,pets,states}.json (248 ninjas únicos, 5 líderes com variantes de talento, 12 invocações); traduções PT-BR para ~180 nomes base + 60 sufixos; correção de IDs de estado (8 dígitos), dedupe, gatilhos com prioridade da descrição oficial
- Motor de combos espelhando o combo.js oficial: src/lib/nol.ts (buildChains, teamMetrics, SCENARIOS, recommendTeams com pool cap 28 + diversidade por líder, 12 formações curadas verificadas via scripts/verify_final.py)
- UI (Next.js 16 + shadcn + Tailwind, PT-BR, tema dark ninja): 5 abas — Simulador (líder+talentos+grade 3×3+cadeias animadas+Kuchiyose), Minha Conta (localStorage, pacote F2P), Recomendador (5 cenários: Duelo/Exame/PvE/Sobrevivência/Iniciante com pesos distintos), Banco de Ninjas (filtros por elemento/grau/gatilho + diálogo detalhado), Guia (6 seções: combate, estados, progressão D1-D7, modos, meta, glossário CN→PT)
- Correções pós-testes de browser: dedupe de ids duplicados (180/86), button aninhado (NinjaFace→div), setState em efeito/memo (recommender, page, roster), mapeamento de slots da grade 3×3, contagem dinâmica 248
- Verificação agent-browser: todas as abas, diálogo de detalhes (Mei Terumī), recomendador com pool 20 e 248 (combo de 10 golpes encontrado: Fogo+Mitsuki+Madara+Chiyo), mobile 390px, footer sticky, console sem erros, lint limpo

Stage Summary:
- App web completo e verificado rodando em / (Next.js 16 + TS + Tailwind 4)
- Dados 100% oficiais do jogo (mesma fonte do simulador da comunidade hyrzol.qq.com), traduzidos e estendidos com otimizador próprio de formações por cenário
- Artefatos: src/lib/nol.ts, src/components/nol/*, src/data/*.json, scripts/*.py (reproduzíveis)

---
Task ID: 3
Agent: main (Super Z)
Task: Evoluir o app para "SISTEMA DOMINUS" (Módulo A: engine de permutações + Módulo B: central de inteligência) com rebrand cyberpunk

Work Log:
- Nova rodada de mineração: meta 2026, CDKeys (HY6666/HN8888/GM2025/HY9999 + canais oficiais de resgate jan/2026), servidores WeChat vs QQ, builds F2P e guerra ninja (arquivos em research/)
- Módulo A criado: src/lib/dominus.ts — otimizador de permutações (triplas do pool × 6 distribuições FRENTE/MEIO/FUNDO × 27 builds de talento × 5 mains), score = chases + CC + F2P + fit de posição; solvePositions() posiciona tanque na frente e alcance no fundo; bestMainVerdicts() coroa o melhor main por cenário
- Módulo B criado: src/data/intel.json + src/components/nol/intel.tsx — relógios CN↔Brasília ao vivo (−11h fixo), painel de eventos semanais com confiança oficial/padrão, painel de CDKeys com copiar, rotina WeChat, QQ vs WeChat, diretório de 11 fontes de dados, cheat-sheet de busca CN→PT e relatório do meta 2026
- Rebrand: page.tsx (SISTEMA DOMINUS, tabs Dominus/Simulador/Minha Conta/Intel/Ninjas/Guia), layout.tsx (metadata), globals.css (efeitos glow/scanline/pulse), reskin laranja→esmeralda em simulator/roster/database/guide/ui-bits
- Formações clássicas comprovadas integradas ao tab DOMINUS; recommender.tsx obsoleto removido
- Correções: bug de referência na cadeia do DominusCard, comentários inválidos no CSS
- Incidente: cache do Turbopack corrompido com CSS antigo (500 persistente) → resolvido limpando .next e relançando .zscripts/dev.sh
- Verificação agent-browser: DOMINUS com pool 248 (Score 269, combo de 9 golpes Terra+Mitsuki+Hayate+Temari), grid 3×3 com rótulos FRENTE/MEIO/FUNDO, "Simulador →" carrega a formação, Intel com relógios ao vivo corretos, CDKey copiável, mobile 390px responsivo, console sem erros, lint limpo

Stage Summary:
- SISTEMA DOMINUS v2.0 completo e verificado: 6 abas, engine de permutações + central de inteligência PT-BR
- README.md com instruções de deploy Vercel (100% client-side, sem banco)
- Artefatos novos: src/lib/dominus.ts, src/data/intel.json, src/components/nol/{dominus,intel}.tsx, README.md
