# -*- coding: utf-8 -*-
# ============================================================
# SISTEMA DOMINUS — v7.8 (parte 1): dados
# 1) corrige 52 namePt que ainda tinham chinês
# 2) cria src/data/ninja_aliases.json (apelidos da comunidade BR:
#    Genma = Homem Mascarado (Caminho do Ninja), Guruguru = Rosto
#    Espiral (Guerra Ninja), Moo, White Zetsu...)
# 3) traduz os tokens "via X" da linha de lançamento no summary
# ============================================================
import json, re

BASE = '/home/z/my-project/src/data/'

# ---------- 1) namePt fixes ----------
NAME_FIXES = {
    '230': 'Shikaku Nara',
    '75': 'Kakashi Hatake [Kamui]',
    'AD0001': 'Mū (2º Tsuchikage)',
    'AD0002': 'Obito Uchiha (Lança do Pântano)',
    'AD0011': 'Minato Namikaze (Traje de Verão)',
    'AD0013': 'Killer Bee (Jovem)',
    'AD0015': 'A (3º Raikage)',
    'AD0021': 'Gengetsu Hōzuki (2º Mizukage)',
    'AD0024': 'Sakura (Neve)',
    'AD0025': 'Tobirama Senju (Dança da Lâmina)',
    'AD0029': 'Pain (Reunião dos Seis Caminhos)',
    'AD0035': 'Ino Yamanaka (Fada)',
    'AD0036': 'Madara Uchiha (Edo Tensei · Libertado)',
    'AD0039': 'Kakashi Hatake (Saga do Andarilho)',
    'AD0041': 'Kushina Uzumaki (Verão)',
    'AD0045': 'Orochimaru (Jovem)',
    'AD0047': 'Kisame Hoshigaki (Tubarão Selvagem)',
    'AD0048': 'Toroi (Edo Tensei)',
    'AD0049': 'Black Zetsu',
    'AD0050': 'Motoi',
    'AD0051': 'Udon (Jovem)',
    'AD0052': 'Hiruzen Sarutobi (Herdeiro do Hokage)',
    'AD0053': 'Kurenai Yūhi (Ano Novo)',
    'AD0055': 'A (Guerra Ninja)',
    'AD0057': 'Jiraiya (Romancista)',
    'AD0058': 'Mabui',
    'AD0059': 'Karui',
    'AD0061': 'Obito Uchiha (Guerra Ninja)',
    'AD0062': 'Ōmoi',
    'AD0066': 'Killer Bee (Bijū)',
    'AD0069': 'Sasuke Uchiha (Saga do Andarilho)',
    'AD0072': 'Aburame Torune',
    'AD0073': 'Jiraiya (Jovem)',
    'AD0074': 'Shisui Uchiha (Susanoo)',
    'AD0076': 'Yamanaka Fū',
    'AD0077': 'Itachi (Samurai da Lua Escarlate)',
    'AD0079': 'Karin (Manto da Akatsuki)',
    'AD0080': 'Ino Yamanaka (Guerra Ninja)',
    'AD0081': 'Moegi Kazamatsuri (Jovem)',
    'AD0084': 'Kakashi Hatake (Ano Novo)',
    'AD0085': 'Tobirama Senju (Edo Tensei)',
    'AD0086': 'Shikamaru Nara (Guerra Ninja)',
    'AD0087': 'Hashirama Senju (Kimono)',
    'AD0088': 'Chōji Akimichi (Guerra Ninja)',
    'AD0090': 'Madara Uchiha (Edo Tensei)',
    'AD0091': 'Shisui Uchiha (Jovem)',
    'AD0093': 'Obito Uchiha (Fúria)',
    'AD0094': 'Rock Lee (Guerra Ninja)',
    'AD0095': 'Jūgo (Manto da Akatsuki)',
    'AD0096': 'Suigetsu (Manto da Akatsuki)',
    'AD0097': 'Mū (Edo Tensei)',
    'AD0099': 'Nagato (Esquadrão Sapo)',
}

# ---------- 2) apelidos da comunidade BR ----------
ALIASES = {
    'AD0006': {'alias': 'Genma', 'note': 'apelido da comunidade BR para o Homem Mascarado (Caminho do Ninja)'},
    'AD0031': {'alias': 'Guruguru', 'note': "o 'Guruguru' dos vídeos — Rosto Espiral (Guerra Ninja), o time de TERRA do meta"},
    'AD0001': {'alias': 'Moo', 'note': 'Mū escrito pela comunidade BR'},
    '155': {'alias': 'White Zetsu', 'note': 'o Zetsu da doutrina do Lobo (Gengetsu + Mū + White Zetsu)'},
    '212': {'alias': 'Gengetsu', 'note': 'o carry universal das masmorras'},
}

# ---------- 3) tokens "via X" da linha de lançamento ----------
VIA = {
    '限定招募': 'Banner Limitado',
    '忍界远征': 'Expedição Ninja',
    '活动招募': 'Banner de Evento',
    '封印招募': 'Banner do Selo',
    '特惠礼包': 'Pacote Especial',
    '强忍降临': 'Banner de Força',
    '参与庆典活动获取': 'evento de aniversário do jogo',
    '签到币兑换': 'moeda de check-in',
    '远征战令': 'Passe da Expedição',
    '新春活动': 'evento de Ano Novo Lunar',
    '竞技场赛季奖励获取': 'prêmio de temporada da Arena',
    '竞技场赛季奖励': 'prêmio de temporada da Arena',
    '七周年庆典活动': '7º aniversário do jogo',
    '活动获取': 'evento',
    '传说降临': 'Banner Lendário',
    '远征挑战': 'desafio da Expedição',
    '签到兑换': 'check-in',
    '限定活动': 'evento limitado',
    '限定招募获取': 'Banner Limitado',
    '招募': 'Banner',
}

PapelFix = {'攻击': 'Ataque', '防御': 'Defesa', '辅助': 'Suporte', '治疗': 'Cura'}

arr = json.load(open(BASE + 'ninjas.json', encoding='utf-8'))
cjk = re.compile(r'[\u4e00-\u9fff]')
fixed = 0
for n in arr:
    if n['id'] in NAME_FIXES:
        n['namePt'] = NAME_FIXES[n['id']]
        fixed += 1
    s = n.get('summary') or ''
    if s:
        m = re.match(r'Lançado em ([\d-]+) via (.+?)\. Papel: (.+?)\.?$', s)
        if m:
            via = VIA.get(m.group(2), m.group(2))
            papel = m.group(3)
            papel = PapelFix.get(papel, papel)
            n['summary'] = f'Lançado em {m.group(1)} via {via}. Papel: {papel}.'
json.dump(arr, open(BASE + 'ninjas.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# checagem
resto = [n['id'] for n in arr if cjk.search(n['namePt'])]
print('namePt corrigidos:', fixed, '| ainda com CN:', resto)

json.dump(ALIASES, open(BASE + 'ninja_aliases.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('aliases:', len(ALIASES))
