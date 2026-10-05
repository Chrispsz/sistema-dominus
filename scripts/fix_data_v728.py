# -*- coding: utf-8 -*-
# ============================================================
# v7.28-MAINS-REAIS — CORREÇÃO DOS 5 GATILHOS DE CHASE desmentidos
# pelos prints 主角天赋→追打详情 (29/09 20:57-21:03, 5 Mains).
# REGRA DO PROJETO: o PRINT DO JOGO é a verdade final — a descrição
# da API perde quando contradiz o jogo (nota registrada em cada campo).
# Evidências (blocos da cadeia, sem ambiguidade):
#  64 水龙弹之术   : disparou com 大浮空 pendente (B3 após 吹飞) → trig FLA
#                    (des diz 小浮空 — desmentida; ocorrência direta)
#  66 岩拳术·坠    : disparou com 击退 pendente (B3 após 柳之舞) → trig REP
#                    (des diz 倒地 — desmentida; causado 小浮空 ✓)
#  32 查克拉手术刀 : por eliminação nas 3 cadeias da conta (não disparou
#                    com DER pós-queda, nem com FLA, nem com REP) → trig FLB;
#                    causado FLA confirmado pela cadeia da mística dele (terra)
#  1  起空脚       : gatilho FLB e causado FLA (contagens do fogo fecham
#                    2/3/1/3; causado FLB desmentido por contagem; FLA vs REP
#                    indistinguível nas contagens — FLA escolhido, ver nota)
#  65 豪火球之术   : NÃO disparou com 大浮空 pendente (contagem do Naruto 3)
#                    → trig FLB (des diz 大浮空 — desmentida)
# ============================================================
import json

FIXES = {
    'ninjas.json': {
        '1':  [{'name_contains': '起空脚',      'triggers': ['30000054'], 'effects': ['30000055'],
                'nota': 'v7.28: print 29/09 (fogo 2/3/1/3) — gatilho 小浮空 e causado 大浮空; a des da dizia 倒地→小浮空. Causado FLA vs REP indistinguível nas contagens: FLA escolhido (起空 = lançar para cima); 1 print do bloco do Naruto decide.'}],
        '32': [{'name_contains': '查克拉手术刀', 'triggers': ['30000054'],
                'nota': 'v7.28: prints 29/09 (água: cadeia do Main para em 3 com DER pós-queda; terra: cadeia da mística do próprio Kabuto dispara com 小浮空) — gatilho 小浮空; a des dizia 倒地. Causado 大浮空 confirmado pelo print.'}],
    },
    'leaders.json': {
        '64': [{'name_contains': '水龙弹之术',   'triggers': ['30000055'],
                'nota': 'v7.28: print 29/09 (água, bloco 3 da cadeia do Main) — dispara com 大浮空 pendente e causa 击退; a des dizia 小浮空. O PRINT DO JOGO VENCE.'}],
        '65': [{'name_contains': '豪火球之术',   'triggers': ['30000054'],
                'nota': 'v7.28: print 29/09 (fogo: contagem do Naruto 3 fecha só se 豪火球 NÃO disparar com 大浮空) — gatilho 小浮空; a des dizia 大浮空. Causado 小浮空 mantido (des).'}],
        '66': [{'name_contains': '岩拳术·坠',    'triggers': ['30000056'],
                'nota': 'v7.28: print 29/09 (terra, bloco 3 da cadeia do Main) — dispara com 击退 pendente e causa 小浮空; a des dizia 倒地. O PRINT DO JOGO VENCE.'}],
    },
}

for path, per_leader in FIXES.items():
    data = json.load(open(f'src/data/{path}'))
    n_fix = 0
    for unit in data:
        rules = per_leader.get(str(unit.get('id')))
        if not rules:
            continue
        for rule in rules:
            for c in unit.get('chases', []):
                if rule['name_contains'] in c.get('name', ''):
                    old_t = c.get('triggers')
                    old_e = c.get('effects')
                    c['triggers'] = rule['triggers']
                    if 'effects' in rule:
                        c['effects'] = rule['effects']
                    c['nota'] = rule['nota']
                    n_fix += 1
                    print(f"[{path}] {unit['id']} {c['name']}: trig {old_t}→{c['triggers']} eff {old_e}→{c.get('effects')}")
    json.dump(data, open(f'src/data/{path}', 'w'), ensure_ascii=False, indent=2)
    print(f'{path}: {n_fix} chases corrigidas')
print('ok')
