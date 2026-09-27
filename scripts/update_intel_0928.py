#!/usr/bin/env python3
# Atualiza intel.json 27/09 → 28/09: kits dos novos ninjas + economia F2P + outubro
import json

P = '/home/z/my-project/src/data/intel.json'
d = json.load(open(P))
d['updated'] = '2026-09-28'

# ---------- eventos: ajustes de outubro ----------
ev = d['events']
for e in ev:
    if 'Hanabi' in e['name']:
        e['tip'] = ('Recrutamento limitado 01/10→30/11 CN. Tarefas 花火缭乱 01–13/10 trocam 发饰/锤子 por fragmentos DELA + S aleatório + 修行灵玉. '
                    'VEREDITO COMUNIDADE (B站): suporte de 先攻 divertida, ok p/ contas novas, NÃO quebra o meta — F2P pode pular e guardar para o próximo 封印招募 SS.')
ev.insert(1, {
    'day': '01/10 CN',
    'name': 'Recarga de outubro: 充值返利 + Loja de festival',
    'cn': '01/10 05:00 → 09/10 05:00',
    'br': '30/09 18:00 → 08/10 18:00',
    'conf': 'oficial',
    'tip': 'Recarga acumulada dá 忍具 limitado + pedras de forja. F2P: ignore, mas anote que os PACOTES de 点券/福袋 de 25/09–02/10 são os únicos com C/B aceitável se você já decidiu investir pouco.'
})
ev.insert(2, {
    'day': '~29–30/09 CN',
    'name': 'PREVISÃO: preview dos servidores de outubro (新服开启预告)',
    'cn': 'padrão mensal: fim do mês ~18:00 CN',
    'br': '~07:00 (mesmo dia)',
    'conf': 'padrão',
    'tip': 'Toda véspera de mês a Tencent publica o calendário de servidores novos (fonte: feed oficial). Se você quer começar em OUTUBRO, espere o anúncio e entre no DIA 1 do servidor — bônus de abertura valem um S inteiro.'
})

# ---------- cdkeys: próxima janela ----------
cd = d['cdkeys']
cd['activeWindows'][0]['status'] = 'JANELA ATIVA — EXPIRA EM 30/09 23:59 CN (12:59 BR)! ÚLTIMOS DIAS'
cd['activeWindows'][1] = {
    'label': 'Próximo lote — manutenção provável 08/10 (5ª feira)',
    'reward': 'Novo 口令码 (padrão: pós-manutenção com queda; outubro tem versão nova de Hanabi, chance de lote duplo 01/10 + 08/10)',
    'validUntilCn': 'anunciado junto (padrão: fim do mês)',
    'validUntilBr': '—',
    'status': 'AGUARDANDO — vigiar 公众号 dia 08/10 ~12:00 CN (01:00 BR)',
    'where': '公众号 火影忍者忍者新世代 → post pós-manutenção'
}

# ---------- novas seções ----------
d['newNinjas'] = {
    'title': 'WAVE NOVA MAPEADA — kits completos traduzidos (fonte: estação oficial ninja-data, verificado 28/09)',
    'note': 'Estes ninjas AINDA NÃO estão na API do simulador (zlkdatasys) — este sistema já os tem no banco e no otimizador. Estados novos: 劫脉 = Meridião Tomada, 沐光 = Banho de Luz, 心动 = Palpitação (stack), 封禁 = Banimento.',
    'ninjas': [
        {
            'id': '11020001', 'pt': 'Teuchi (Ichiraku)', 'cn': '手打', 'grade': 'SS', 'element': 'Fogo',
            'how': 'Expedição Ninja S25 — passe 令状 (F2P!)', 'release': '11/09/2026',
            'verdict': 'PRIZE F2P DA TEMPORADA. Healer de elite: cura 30% + Foco + imunidade, corta 50% do dano recebido pelo mais machucado (3 hits), imune a Confusão/estados de chase e quebra 结印 inimigo com -5 chakra. Sem chase — ele SUSTENTA o time que persegue. Se você está fazendo a Expedição, este SS é seu.',
            'kit': [
                {'slot': '奥义', 'name': '非预制现做美味 (Delícia Feita na Hora)', 'des': '[Foco] p/ todo o time: cura 30% da vida de ninjutsu, +30% 五行攻 crescente, imunidade a estados negativos até o fim do turno. Em 必杀: ataques do time com acerto garantido no turno.'},
                {'slot': '普攻', 'name': '备膳 (Preparo)', 'des': 'Protege a si e ao aliado com menor vida: -50% de dano nos próximos 3 hits (não acumula). Da 2ª ação normal em diante troca por [及时即食美味].'},
                {'slot': '被动', 'name': '好女儿好帮手 (Boa Filha, Boa Ajudante)', 'des': 'Time acumula 美味: +5 por normal/chase, +15 por 奥义. Aos 100 → libera [看板娘菖蒲 (Ayame)] manualmente. Acumula até 300 e FUNCIONA APÓS MORRER.'},
                {'slot': '被动', 'name': '传说的食谱 (Receita Lendária)', 'des': 'Imune a [Confusão] e [estados de chase]. Após a 1ª 奥义 do time no turno → dispara [厨忍新赛场]; quando ela some → [代金券发放].'},
                {'slot': '被动', 'name': '擀面杖手里剑 (Rolo-Shuriken)', 'des': 'Inimigo que 结印 no seu frontal: 1% de dano garantido no último da fila + interrompe + Confusão (1x/turno) e -5 chakra POR 结印 inimigo. Anti-mago natural.'},
            ],
        },
        {
            'id': '11012801', 'pt': 'Hinata (Caminho do Ninja)', 'cn': '雏田[忍者之路]', 'grade': 'S', 'element': 'Raio',
            'how': 'Recrutamento de Evento (setembro)', 'release': '01/09/2026',
            'verdict': 'MURALHA OFENSIVA: 2 奥义 por turno com interrupt + Meridião Tomada, esquiva 1x/turno que CONTRA-ATACA com 100% e ainda pune quem tem 劫脉 com acerto garantido + crit alto. Chase DUPLO (Derrubado OU Repulsão) — encaixa em dois loops diferentes. Vínculo 忍者之路 com Sasuke RTN + Homem Mascarado.',
            'kit': [
                {'slot': '奥义', 'name': '柔步双狮拳 (Punho Duplo Leão)', 'des': '2x NO MESMO TURNO: 200% de dano, interrompe, aplica [劫脉] e Repulsão. Recarrega [守护八卦六十四掌]. Em 必杀: +30% dano.'},
                {'slot': '普攻', 'name': '柔拳法 (Punho Suave)', 'des': '100% no frontal, +15% 体忍 crescente pro time, chance de Derrubado + [劫脉].'},
                {'slot': '追打', 'name': '八卦空狮掌 (Palma do Leão Vazio)', 'des': 'Persegue DERRUBADO e REPULSÃO: 30% + Repulsão + [劫脉]. A chave dos dois loops.'},
                {'slot': '被动', 'name': '守护八卦六十四掌 (Guardião 64 Palmas)', 'des': 'Esquiva 1x/turno. Ao esquivar: 100% de dano no atacante + [劫脉] + 1 normal extra.'},
                {'slot': '被动', 'name': '白眼 (Byakugan)', 'des': 'Contra inimigo com [劫脉]: ataque com acerto garantido + chance altíssima de crítico.'},
            ],
        },
        {
            'id': '11160201', 'pt': 'Hanabi Hyūga (Fada)', 'cn': '日向花火[仙子]', 'grade': 'S', 'element': 'Raio',
            'how': 'Recrutamento Limitado 01/10→30/11 (banner de outubro)', 'release': '01/10/2026',
            'verdict': 'BANNER DE OUTUBRO. Motor de 奥义: devolve chakra do front-liner, corta cooldown, +60% de dano de 奥义 com crit garantido e ainda dispara 贯月 extra a cada 奥义 aliada. Comunidade: divertida/boa p/ start, NÃO é meta. Decisão F2P: PULAR e guardar para 封印招募 SS.',
            'kit': [
                {'slot': '奥义', 'name': '花火流·照君 (Iluminação)', 'des': '100% em TODO o time inimigo + interrompe o alvo escolhido. Dá [沐光] ao 1º da fila aliada (2 com 必杀).'},
                {'slot': '普攻', 'name': '花火流·环月 (Anel da Lua)', 'des': '80% em 3–4 alvos + 45% de Confusão + chance de Flutuação Baixa.'},
                {'slot': '追打', 'name': '花火流·清辉 (Brilho Puro)', 'des': 'Persegue DERRUBADO: 30% em 3–4 alvos + 45% Confusão + Flutuação Baixa.'},
                {'slot': '被动', 'name': '循光 (Ciclo de Luz)', 'des': 'Aliado com [沐光] usando 奥义: chakra devolvido, cooldown -1, +60% dano de 奥义 por 2 turnos, acerto garantido + crit alto. Consome o [沐光].'},
                {'slot': '被动', 'name': '圆缺 (Ciclo da Lua)', 'des': 'Entra com [沐光] e 100 de 必杀值. Após CADA 奥义 aliada: dispara [花火流·贯月] (1x/turno).'},
            ],
        },
        {
            'id': '11002111', 'pt': 'Sasuke (Caminho do Ninja)', 'cn': '佐助[忍者之路]', 'grade': 'S', 'element': 'Raio',
            'how': 'Recrutamento Limitado (agosto — encerrado)', 'release': '01/08/2026',
            'verdict': 'STACKER DE 心动: +30% de dano por 5 stacks no alvo (CAP +500%!) e +30% 体忍/crit por ALIADA FEMININA no time — escala com Hinata RTN/Hanabi. Chase por combo de 10 hits que aplica 点燃. Se fechou ele no agosto, construa em volta das meninas.',
            'kit': [
                {'slot': '奥义', 'name': '炫技 (Exibição)', 'des': '100% em 3–4 alvos + Confusão + 1 [心动]. Time ganha -20% de dano recebido por 1 turno. Em 必杀: +3 [心动] extras.'},
                {'slot': '普攻', 'name': '薄赠 (Pequeno Presente)', 'des': '100% no de MENOR vida + 3 [心动], chance de Derrubado, +8% 体忍 crescente.'},
                {'slot': '追打', 'name': '火遁·烬香 (Fogo: Brasa Aromática)', 'des': 'Persegue COMBO DE 10 HITS: 30% em 3–4 alvos + 点燃 + 1 [心动]; cooldown da 奥义 -1 e +5% 体忍.'},
                {'slot': '被动', 'name': '洒脱 (Descontraído)', 'des': 'Por 5 stacks de [心动] no alvo: +30% de dano (até +500%). 30 stacks acumulados no frontal → dispara [撩拨] (1x/turno).'},
                {'slot': '被动', 'name': '风情 (Charme)', 'des': 'Tem [瞬身]. Por ALIADA FEMININA: +30% 体忍 e crítico. Ao ser atacado: +1 [心动] no atacante.'},
            ],
        },
        {
            'id': '11081101', 'pt': 'Homem Mascarado (Caminho do Ninja)', 'cn': '神秘面具男[忍者之路]', 'grade': 'SS', 'element': 'Vento',
            'how': 'Recrutamento do Selo 封印招募 (agosto — rota dos 50 frags)', 'release': '14/08/2026',
            'verdict': 'O CHEFE DA WAVE RTN: 奥义 em 6–8 alvos que ROUBA TODOS os normais do alvo, dispel de escudo no normal, chase que DEVOLVE chakra e acelera cooldown, +1 chase EXTRA pro time e vampirismo de 10%. Alvo clássico do 封印招募 F2P — se vai investir frag, é NELE.',
            'kit': [
                {'slot': '奥义', 'name': '大螺旋轮虞 (Grande Espiral)', 'des': '120% em 6–8 inimigos + interrompe o alvo + ROUBA todos os usos de normal. Em 必杀: +30% dano.'},
                {'slot': '普攻', 'name': '九面兽·白玉 (Nove Faces: Branco)', 'des': '80% em 3–4 alvos + DISSIPA ESCUDOS + chance de Flutuação Baixa.'},
                {'slot': '追打', 'name': '九面兽·玄 (Nove Faces: Negro)', 'des': 'Persegue FLUT. BAIXA ou FLUT. ALTA: 30% + Repulsão, +10 chakra e cooldown da própria 奥义 -1 (2x/turno).'},
                {'slot': '被动', 'name': '九面苏婆诃 (Svāhā das Nove Faces)', 'des': 'Poder [黑九尾]: time com 10% de vampirismo de ninjutsu; cada chakra gasto = +0,8% ninjutsu/crit (crit até 85%). Turnos pares → [九面兽·朱青空].'},
                {'slot': '被动', 'name': '九面兽·南北三 (Nove Faces: Sul-Norte)', 'des': 'Após a 1ª 奥义 INIMIGA do turno: 100% no time inimigo + [南北·封禁] no último a agir + o SEU time ganha 1 chase EXTRA.'},
            ],
        },
    ],
}

d['f2pEconomy'] = {
    'title': 'GESTÃO DE RECURSOS F2P — o plano de 12 meses (baseado no calendário oficial real)',
    'note': 'Lógica: o calendário de SS é REGRA, não sorte. Quem sabe quando cada banner volta gasta só no dia certo e chega nos eventos com estoque cheio.',
    'rules': [
        {'name': 'Regra do dia 1º', 'detail': 'Todo dia 1º de mês abre um banner 限定招募 (S). Hanabi (01/10) é o de outubro. NUNCA gaste 招募券 fora do banner que você decidiu fechar — o resto do mês é só farm.', 'priority': 'crítica'},
        {'name': 'Regra do 封印招募', 'detail': 'SS premium via Selo (50 frags + ciclo de apoio que devolve +30) é a ÚNICA rota que vale juntar frag fora de evento. Padrão 2026: 1 封印 a cada ~2–3 meses (Gengetsu 02 → Mū 05 → Masked Man 08). Espere o próximo perto de nov/2026.', 'priority': 'crítica'},
        {'name': 'Expedição Ninja = gerador de SS F2P', 'detail': '2026 teve TWO SS no passe: 不风 (03, 战令) e Teuchi (09). Cada temporada S2x entrega um ninja de passe. Faça TODAS as temporadas: é 1 SS + adornos (玄猫/幽冥) + recursos por ~3 meses de jogo leve.', 'priority': 'alta'},
        {'name': '强忍降临 = só com desconto garantido', 'detail': 'Banner de força (Jiraiya 07, A3 04, Tsunade 01) é caro. Entre só se o evento tiver preço promocional/cumulativo que você ia pagar de qualquer forma. Senão, passe.', 'priority': 'média'},
        {'name': '口令码 = renda obrigatória', 'detail': '2 min por manutenção: WeChat 公众号 → pegar código → resgatar. Lote atual EXPIRA 30/09. Próximo: ~08/10. Somado no ano é equivalente a vários 10-pulls de graça.', 'priority': 'crítica'},
        {'name': 'Invocações: guarde 通灵丸 para o rate-up', 'detail': 'As janelas rate-up (pares por dia) voltam todo mês. Só treine invocação no dia do PAR que fecha SEU loop de chase (ex.: falta Derrubado? espere 小蛞蝓/怒鬼).', 'priority': 'alta'},
        {'name': 'Marco de 60: expedicionário', 'detail': 'A Expedição pede nível 60. De servidor novo: chegue no 60 na 1ª semana (dailies + 体力 comprada 2x/dia) para não perder a fase de 粮草 300 (11/09→25/09 padrão de temporada).', 'priority': 'alta'},
        {'name': 'Fusão (合服) não te derruba', 'detail': 'Fusões juntam servers velhos; server novo nunca é fundido cedo. Outra razão para começar num servidor de 24–29/09 em vez de um de 2024.', 'priority': 'info'},
    ],
    'weeklyChecklist': [
        'SEG 18:00 BR (reset semanal CN): gastar tentativas acumuladas de 斗祭战场 (até 10/sem).',
        'Diário: dailies antes das 18:00 BR + check-in do mini-programa WeChat.',
        '5ª feira pós-manutenção: ler o anúncio no feed oficial + pegar 口令码 no 公众号.',
        'Sáb/Dom: eventos de organização (护送 2ª corrida 07:00–08:30 BR) e lutas de guilda.',
        'Todo dia 1º do mês: decidir o banner do mês ANTES de gastar qualquer 招募券.',
    ],
}

json.dump(d, open(P, 'w'), ensure_ascii=False, indent=2)
print('intel.json atualizado →', d['updated'])
print('seções:', list(d.keys()))
