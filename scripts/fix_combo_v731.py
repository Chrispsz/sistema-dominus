# -*- coding: utf-8 -*-
"""
v7.31-SIM-REF — VERDADE DE DADOS dos gatilhos de COMBO (连击)
=============================================================
Fonte da descoberta: estudo do simulador de referência da comunidade
(senboni/Combo-Simulator — Causes.HighCombo do 端游 clássico) → auditoria
do nosso banco revelou 50 ninjas com chases disparadas por CONTAGEM DE
COMBO que o motor nunca dispara, e 15 limiares colapsados no scrape
(tudo virou combo10; o texto oficial tem 5/10/15/20/30).

Regras de parse (TEXTO OFICIAL = autoridade):
  GATILHO : 追打[N连击]  (formato A)  ou  追打[N]连击  (formato B)
  GANHO   : [N连击] / [N]连击 FORA do gatilho (listas de efeito:
            "造成[25%]伤害、[击退]和[10连击]") → o golpe INJETA N hits
            no contador de combo da rodada.
Grava: ninjas.json corrigido + src/data/combo_derivations.json (prova).
"""
import json
import re
import sys

PATH = 'src/data/ninjas.json'
OUT = 'src/data/combo_derivations.json'

R_TRIG = re.compile(r'追打\[(\d+)连击\]|追打\[(\d+)\]连击')


def combo_parse(des: str):
    """(gatilho, ganho) derivados do texto oficial."""
    if not des:
        return None, None
    t = R_TRIG.search(des)
    trigger = int(t.group(1) or t.group(2)) if t else None
    rest = R_TRIG.sub('', des)
    g = re.search(r'\[(\d+)(?:连击|\]连击)', rest)
    gain = int(g.group(1)) if g else None
    return trigger, gain


def main():
    data = json.load(open(PATH, encoding='utf-8'))
    report = {'fonte': 'texto oficial das skills (detail_v2/admin) — derivação v7.31-SIM-REF',
              'inspiracao': 'simulador de referência senboni/Combo-Simulator (Causes.HighCombo do 端游)',
              'regras': {'gatilho': '追打[N连击] | 追打[N]连击', 'ganho': '[N连击]/[N]连击 fora do gatilho'},
              'fixed': [], 'gains': [], 'verified': 0, 'ninja_gains': 0}

    for n in data:
        for c in (n.get('chases') or []):
            des = c.get('des', '')
            trigger, gain = combo_parse(des)
            db_combo = [t for t in (c.get('triggers') or []) if str(t).startswith('combo')]
            if trigger is not None:
                want = f'combo{trigger}'
                if db_combo and want not in db_combo:
                    old = list(c['triggers'])
                    c['triggers'] = [t for t in c['triggers'] if not str(t).startswith('combo')] + [want]
                    report['fixed'].append({'ninja': n['name'], 'grade': n['grade'], 'skill': c['name'],
                                            'skillId': c.get('skillId'), 'antes': old, 'depois': c['triggers']})
                elif not db_combo:
                    c.setdefault('triggers', []).append(want)
                    report['fixed'].append({'ninja': n['name'], 'grade': n['grade'], 'skill': c['name'],
                                            'skillId': c.get('skillId'), 'antes': [], 'depois': c['triggers']})
                else:
                    report['verified'] += 1
            if gain is not None:
                c['comboGain'] = gain
                report['gains'].append({'ninja': n['name'], 'skill': c['name'], 'comboGain': gain,
                                        'tambemGatilho': trigger})
            elif trigger is None and db_combo:
                # gatilho combo no DB sem respaldo no texto — mantém e registra para revisão
                report.setdefault('suspeitos', []).append({'ninja': n['name'], 'skill': c['name'], 'des': des[:120]})
        for kind in ('normal', 'mystic'):
            s = n.get(kind)
            if not s:
                continue
            _, gain = combo_parse(s.get('des', ''))
            if gain is not None:
                s['comboGain'] = gain
                report['ninja_gains'] += 1

    json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(report, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"limiares corrigidos : {len(report['fixed'])}")
    print(f"verificados ok      : {report['verified']}")
    print(f"chases com ganho    : {len(report['gains'])}")
    print(f"normais/místicas com ganho: {report['ninja_gains']}")
    print(f"suspeitos           : {len(report.get('suspeitos', []))}")
    for s in report.get('suspeitos', []):
        print('  ⚠', s['ninja'], '|', s['skill'], '|', s['des'][:90])


if __name__ == '__main__':
    sys.exit(main())
