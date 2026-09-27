'use client'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { STATES, MOVE_STATES } from '@/lib/nol'
import { SectionTitle, StateChip } from './ui-bits'

export default function Guide() {
  return (
    <div className="space-y-4">
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="🎓" title="Guia Definitivo — Naruto OL (忍者新世代)" sub="Tudo que você precisa para dominar o jogo desde o primeiro dia" />
          <Accordion type="multiple" defaultValue={['combate', 'estados']} className="w-full">
            <AccordionItem value="combate" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">⚔️ 1. Como funciona a batalha</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <p><b className="text-emerald-300">Turnos e iniciativa:</b> a batalha é em turnos. A ordem de ação é definida pelo valor de iniciativa (先手) de cada ninja — quanto maior, mais cedo age. Começar a cadeia com seu ninja mais rápido garante que as perseguições disparem na ordem planejada.</p>
                <p><b className="text-emerald-300">Chakra (查克拉):</b> o time começa com chakra inicial e acumula por rodada. Cada ÓTIMA (místico) tem custo (20–60) e recarga (冷却). Times eficientes gastam pouco e usam místico todo round.</p>
                <p><b className="text-emerald-300">Os 3 tipos de habilidade ativa:</b></p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><b>ÓTIMA (奥义):</b> habilidade suprema manual, com custo/recarga — geralmente causa estados.</li>
                  <li><b>Ataque Normal (普攻):</b> automática todo turno — a principal <i>gatilho</i> de cadeias.</li>
                  <li><b>Perseguição (追打):</b> automática! Dispara quando um aliado causa o estado que ela persegue. É o coração dos combos.</li>
                </ul>
                <p><b className="text-emerald-300">Formação 3×3:</b> o líder fica no centro. Linha da frente (tanques) apanha primeiro; linha de trás (ataques/suporte) é mais protegida. Posição importa para quem o inimigo ataca primeiro.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="estados" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">🌀 2. Estados e o sistema de perseguição (追打)</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <p>Cada ataque pode aplicar um <b>estado</b> no alvo. As perseguições dos seus outros ninjas <b>reagem automaticamente</b> a esses estados, criando cadeias:</p>
                <div className="rounded-lg bg-stone-800/60 border border-stone-700 p-3 font-mono text-xs text-slate-300">
                  Normal causa <StateChip id="30000054" /> → Perseguição A dispara e causa <StateChip id="30000056" /> → Perseguição B dispara e causa <StateChip id="30000053" /> → ...
                </div>
                <p className="font-semibold text-emerald-300">Os 4 estados de movimento (mantêm a cadeia viva):</p>
                <div className="grid grid-cols-2 gap-2">
                  {MOVE_STATES.map(s => (
                    <div key={s} className="flex items-center gap-2 rounded border border-stone-700 bg-stone-800/50 p-2">
                      <StateChip id={s} />
                      <span className="text-xs">{STATES[s].pt} <span className="text-slate-500">({STATES[s].cn})</span></span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Regra de ouro: para o combo continuar, a perseguição precisa <b>causar</b> um novo estado de movimento que outro ninja persegue. Perseguições que causam Ignição/Veneno encerram o movimento, mas aplicam dano contínuo.</p>
                <p className="font-semibold text-purple-300">Estados de controle (não movem, mas travam o inimigo):</p>
                <div className="flex gap-1.5 flex-wrap">
                  {['40000205', '40000206', '40000203', '40000204', '40000202', '40000201'].map(s => (
                    <span key={s} className="flex items-center gap-1 text-xs rounded border border-stone-700 bg-stone-800/50 px-2 py-1">
                      <StateChip id={s} /> {STATES[s].pt}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Imobilizado (定身) e Confusão (混乱) são os mais fortes no PvP: impedem ações e viram a luta. Selo de Chakra (封穴) bloqueia a ÓTIMA do inimigo.</p>
                <p className="text-xs text-slate-400"><b>Limite de uso:</b> cada perseguição diz &quot;每回合至多[N]次&quot; — pode disparar N vezes por rodada. Perseguições ×2 (como a do Mestre do Raio) formam loops gigantes.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="progressao" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">🗺️ 3. Progressão inicial — Dia 1 ao Dia 7</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <p><b className="text-emerald-300">Dia 1:</b> complete a campanha até travar no nível (o cap do primeiro dia gira em torno do nv. 32). Use o Time 7 (Naruto/Sasuke/Sakura) — a formação inicial perfeita com o Mestre do Raio. Faça todas as missões diárias e de主线 (principal).</p>
                <p><b className="text-emerald-300">Dia 2–3:</b> comece o <b>Exame Ninja</b> (torre de 忍考) — suba até onde conseguir diariamente; cada 5 níveis dá recompensas grandes. Evolua equipamentos (忍具) e melhorie talentos do líder — eles valem mais que trocar de ninja.</p>
                <p><b className="text-emerald-300">Dia 4–5:</b> Prova de Sobrevivência (生存试炼) diária por pontos — é a fonte de pedras de aprimoramento. Monte um time com cura para as lutas longas.</p>
                <p><b className="text-emerald-300">Dia 6–7:</b> junte-se a uma Organização (组织) — desbloqueia loja, boss de guilda e buff de stats. Comece a guardar moedas de recruta para os banners de grau S/SS.</p>
                <p className="text-xs text-slate-400">💡 Regra F2P: <b>formação perfeita &gt; raridade</b>. Um time A/B com cadeia de 4 golpes vence um time S aleatório sem sinergia.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="modos" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">🏟️ 4. Modos de jogo e eventos</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <p><b className="text-emerald-300">Duelo/Arena (竞技场):</b> PvP ranqueado. Controle (Imobilizado/Confusão) e iniciativa mandam. Ataque de dia, defesa de noite: configure seu time de defesa também.</p>
                <p><b className="text-emerald-300">Exame Ninja (忍者考试):</b> torre PvE com centenas de níveis, reseta dificuldade por versão. Requer tanque + cura + cadeia. Os guias da comunidade usam formações como Terra+Iruka+Naruto+Asuma nas fases 90+.</p>
                <p><b className="text-emerald-300">Prova de Sobrevivência (生存试炼):</b> 15 lutas seguidas mantendo a vida. Cura/escudos e Veneno são reis. Recompensa: pedras e moedas.</p>
                <p><b className="text-emerald-300">Boss Mundial / Invasão:</b> dano em alvo único gigante — leve sua maior cadeia de perseguições e buff de ataque.</p>
                <p><b className="text-emerald-300">Organização (组织):</b> guilda com boss semanal, loja de fragmentos e bônus de stats para todos.</p>
                <p><b className="text-emerald-300">Eventos temporários:</b> eventos de horda (use AoE), torneios temáticos e banners duplos de recruta no fim de semana. Guarda sempre ~10 recrutamentos para eventos.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="meta" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">🔥 5. Meta, raridades e caminho F2P</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <p><b className="text-emerald-300">Raridades:</b> B (comum) → A (raro) → S (épico) → SS (lendário). O jogo hoje se chama <i>火影忍者：忍者新世代</i> e recebe ninjas SS novos periodicamente (era 忍界大战/Guerra Ninja no topo do meta).</p>
                <p><b className="text-emerald-300">Qual líder escolher?</b></p>
                <ul className="list-disc pl-6 space-y-1">
                  <li><b>Raio (黑夜之刃):</b> melhor para começar — dano alto, perseguição ×2, loops de PvP.</li>
                  <li><b>Terra (赤色岩拳):</b> tanque/escudos — rei do Exame Ninja e Sobrevivência.</li>
                  <li><b>Água (碧蓝之牙):</b> cura e veneno — melhor sustentação.</li>
                  <li><b>Vento (疾风舞者):</b> AoE e combo com mulheres — farm rápido.</li>
                  <li><b>Fogo (红莲之瞳):</b> ilusões e controle — PvP tático.</li>
                </ul>
                <p><b className="text-emerald-300">Onde gastar:</b> nunca gaste moedas de recruta em banner comum; espere banner S/SS garantido. Priorize: talentos do líder &gt; equipamento do time principal &gt; 1 time secundário para Sobrevivência.</p>
                <p><b className="text-emerald-300">Meta atual (fim de jogo):</b> ninjas Edo Tensei (秽土转生) e Guerra Ninja (忍界大战) formam o topo. Mas note: o sistema de perseguição é o mesmo — use o Recomendador aqui para achar os loops com o que você tem!</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="glossario" className="border-stone-700">
              <AccordionTrigger className="text-slate-200">🈶 6. Glossário CN → PT (para ler guias chineses)</AccordionTrigger>
              <AccordionContent className="text-sm text-slate-300 space-y-2">
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {[
                    ['奥义 (àoyì)', 'ÓTIMA / místico'],
                    ['普攻 (pǔgōng)', 'ataque normal'],
                    ['追打 (zhuīdǎ)', 'perseguição (chase)'],
                    ['倒地 (dǎodì)', 'Derrubado'],
                    ['小浮空 (xiǎo fúkōng)', 'Flutuação Baixa'],
                    ['大浮空 (dà fúkōng)', 'Flutuação Alta'],
                    ['击退 (jītuì)', 'Repulsão'],
                    ['点燃 (diǎnrán)', 'Ignição'],
                    ['中毒 (zhòngdú)', 'Veneno'],
                    ['定身 (dìngshēn)', 'Imobilizado'],
                    ['混乱 (hǔnluàn)', 'Confusão'],
                    ['封穴 (fēngxué)', 'Selo de Chakra'],
                    ['查克拉 (chákèlā)', 'Chakra'],
                    ['阵容 (zhènróng)', 'formação'],
                    ['忍者考试', 'Exame Ninja'],
                    ['生存试炼', 'Prova de Sobrevivência'],
                    ['竞技场 (jìngjìchǎng)', 'Arena/Duelo'],
                    ['组织 (zǔzhī)', 'Organização (guilda)'],
                    ['秽土转生', 'Edo Tensei'],
                    ['忍界大战', 'Guerra Ninja'],
                  ].map(([cn, pt]) => (
                    <div key={cn} className="flex justify-between rounded border border-stone-700 bg-stone-800/50 px-2 py-1.5">
                      <span className="text-slate-300">{cn}</span>
                      <span className="text-emerald-300 font-medium">{pt}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Com esse glossário você lê qualquer guia do site oficial (hyrzol.qq.com), 4399 ou Gamersky e entende os nomes das habilidades no jogo.</p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  )
}
