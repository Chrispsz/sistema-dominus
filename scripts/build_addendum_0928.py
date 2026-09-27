#!/usr/bin/env python3
# SISTEMA DOMINUS — builder do addendum (estação a20241212 → app schema)
# Funde ninjas novos em src/data/ninjas.json e gera src/data/releases.json
import json, re, glob, os

BASE = '/home/z/my-project'
ST = f'{BASE}/research/ninja_data_new'
OUT = f'{BASE}/src/data'

# ---------- carga estação ----------
def load_station(f):
    t = open(f).read()
    s = t[t.find('['):t.rfind(']') + 1]
    return json.loads(s)

def flat(node, out):
    if isinstance(node, dict):
        if node.get('children'):
            for c in node['children']:
                flat(c, out)
        else:
            nm = node.get('name') or node.get('cname')
            if nm:
                out[nm] = node.get('value', node.get('cname', ''))
    elif isinstance(node, list):
        for n in node:
            flat(n, out)

station = {}
for f in glob.glob(f'{ST}/*.json'):
    d = load_station(f)
    out = {}
    flat(d, out)
    station[str(out.get('rzwyID'))] = out
print('estação:', len(station))

# ---------- carga app ----------
app = json.load(open(f'{OUT}/ninjas.json'))
items = app if isinstance(app, list) else app.get('ninjas', [])
have = {str(e['ingameId']) for e in items}
print('app:', len(items))

# ---------- traduções ----------
DICT = {e['name']: e['namePt'] for e in items if e.get('name') and e.get('namePt')}
EXTRA = {
    '手打': 'Teuchi', '油女龙马': 'Aburame Ryōma', '不动': 'Fudō', '不缘': 'Fuen', '不风': 'Fūka',
    '信': 'Shin', '枇杷十藏': 'Jūzō Biwa', '加藤断': 'Dan Katō', '山中亥一': 'Inoichi Yamanaka',
    '帕库拉': 'Pakura', '狩': 'Kari', '犬塚花': 'Hana Inuzuka', '丸星古介': 'Maruboshi Kosuke',
    '紫罗': 'Shira', '圈圈脸': 'Rosto Espiral', '木叶丸': 'Konohamaru', '红莲': 'Guren',
    '三船': 'Mifune', '林檎雨由利': 'Ringo Ameyuri', '雲雀': 'Hibari', '千代': 'Chiyo',
}
SUF = {
    '忍者之路': 'Caminho do Ninja', '仙子': 'Fada', '侠客列传': 'Saga do Andarilho', '泳装': 'Traje de Banho',
    '夏装': 'Traje de Verão', '沼之矛': 'Lança do Pântano', '忍界大战': 'Guerra Ninja', '新年': 'Ano Novo',
    '冰雪': 'Neve', '少年篇': 'Jovem', '秽土转生': 'Edo Tensei', '二代土影': '2º Tsuchikage',
    '二代水影': '2º Mizukage', '三代雷影': '3º Raikage', '四代目雷影': '4º Raikage', '晓': 'Akatsuki',
    '"晓"创生': 'Gênese Akatsuki', '化妆舞会': 'Baile de Máscaras', '少女': 'Moça', '九喇嘛连结': 'Vínculo Kurama',
    '斩舞龙吟': 'Dança da Lâmina', '百豪': 'Byakugō', '起爆黏土': 'Argila Explosiva', '忍界大战·解': 'Guerra Ninja - Liberado',
    '花嫁': 'Noiva', '和服': 'Kimono', '圣诞': 'Natal', '西装': 'Terno', '色诱术': 'Sexy Jutsu',
    '疾风传': 'Shippuden', '咒印': 'Selo Amaldiçoado', '千鸟': 'Chidori', '螺旋丸': 'Rasengan',
    '杜门': 'Portão do Limite', '景门': 'Portão da Visão', '暗部': 'ANBU', '神威': 'Kamui',
    '博人传': 'Boruto', '仙人模式': 'Modo Sábio', '十尾人柱力': 'Jinchūriki dos 10 Caudas',
    '新年·解': 'Ano Novo - Liberado', '初代火影': '1º Hokage', '二代火影': '2º Hokage',
    '四代火影': '4º Hokage', '五代火影': '5º Hokage', '断刀·斩首大刀': 'Kubikiribōchō',
}
ELEM = {1: ('Água', '水', '🌊'), 2: ('Fogo', '火', '🔥'), 3: ('Vento', '风', '🌪️'),
        4: ('Raio', '雷', '⚡'), 5: ('Terra', '土', '🪨')}
TAG_PT = {
    '木叶': 'Konoha', '秘传技': 'Hiden', '咒印': 'Selo Amaldiçoado', '带刀': 'Portador de Espada',
    '晓': 'Akatsuki', '轮回眼': 'Rinnegan', '秽土转生': 'Edo Tensei', '人柱力': 'Jinchūriki',
    '沙隐': 'Areia', '音隐': 'Som', '雾隐': 'Névoa', '雨隐': 'Chuva', '云隐': 'Nuvem',
    '岩隐': 'Pedra', '影': 'Kage', '暗部': 'ANBU', '血继限界': 'Kekkei Genkai',
    '忍联合军': 'Aliança Shinobi', '仙术': 'Senjutsu', '宇智波': 'Uchiha', '博人传': 'Boruto',
    '根': 'Raiz', '忍刀七人众': '7 Espadas da Névoa', '剧场版': 'Filme', '尾兽': 'Biju',
}
STATE_ID = {
    '倒地': '30000053', '小浮空': '30000054', '大浮空': '30000055', '击退': '30000056',
    '点燃': '40000101', '中毒': '40000102', '目盲': '40000201', '麻痹': '40000202',
    '封穴': '40000203', '睡眠': '40000204', '定身': '40000205', '混乱': '40000206',
    '标记': '40000301', '虚弱': '40000302', '减速': '40000303', '结印': '40000290',
}

SHORT = {
    '雏田': 'Hinata', '日向花火': 'Hanabi Hyūga', '花火': 'Hanabi', '佐助': 'Sasuke', '鸣人': 'Naruto',
    '鹿丸': 'Shikamaru', '丁次': 'Chōji', '井野': 'Ino', '牙': 'Kiba', '志乃': 'Shino', '李': 'Rock Lee',
    '天天': 'Tenten', '宁次': 'Neji', '我爱罗': 'Gaara', '勘九郎': 'Kankurō', '手鞠': 'Temari',
    '白': 'Haku', '再不斩': 'Zabuza', '兜': 'Kabuto', '红豆': 'Anko', '香燐': 'Karin', '重吾': 'Jūgo',
    '水月': 'Suigetsu', '绝': 'Zetsu', '团藏': 'Danzō', '日向雏田': 'Hinata Hyūga', '日向宁次': 'Neji Hyūga',
}

def name_pt(cn):
    m = re.match(r'^(.+?)\[([^-\]]+)\]$', cn)
    m2 = re.match(r'^(.+?)【(.+?)】$', cn)
    if m:
        base, suf = m.group(1), m.group(2)
        b = DICT.get(base) or EXTRA.get(base) or SHORT.get(base) or base
        s = SUF.get(suf) or suf
        return f'{b} ({s})'
    if m2:
        base, suf = m2.group(1), m2.group(2)
        b = DICT.get(base) or EXTRA.get(base) or SHORT.get(base) or base
        s = SUF.get(suf) or suf
        return f'{b} ({s})'
    return DICT.get(cn) or EXTRA.get(cn) or SHORT.get(cn) or cn

def parse_states(txt, pat=r'追打((?:\[[^\]]+\]|或|和|、|/)+)'):
    ids = []
    # combo-triggers primeiro: 追打[N]连击
    for m in re.finditer(r'追打\[(\d+)\]\s*连击', txt):
        ids.append(f'combo{m.group(1)}')
    txt = re.sub(r'追打\[(\d+)\]\s*连击', ' ', txt)
    for m in re.finditer(pat, txt):
        seg = m.group(1)
        for part in re.split(r'或|和|、|/', seg):
            p = part.strip()
            cm = re.fullmatch(r'\[?(\d+)\]?\s*连击', p)
            if cm:
                ids.append(f'combo{cm.group(1)}')
                continue
            bm = re.fullmatch(r'\[([^\]]+)\]', p)
            if bm:
                p = bm.group(1).strip()
            if p in STATE_ID:
                ids.append(STATE_ID[p])
    return ids

def caused_states(txt):
    ids = []
    for m in re.finditer(r'\[([^\]]+)\]', txt):
        p = m.group(1)
        if p in STATE_ID:
            ids.append(STATE_ID[p])
    return ids

def grade_of(v):
    g = str(v or '').strip().upper()
    return g if g in ('SS', 'S', 'A', 'B') else 'A'

def skills_of(s):
    ay, jn = [], {}
    for k, v in s.items():
        if re.match(r'ay\d+mc$', k):
            idx = k[2:-2]
            ay.append({'idx': idx, 'name': v, 'des': s.get(f'ay{idx}ms', '')})
        elif re.match(r'jn\d+mc$', k):
            idx = k[2:-2]
            jn[idx] = {'name': v, 'des': s.get(f'jn{idx}ms', '')}
    ay.sort(key=lambda x: x['idx'])
    return ay, jn

def build_entry(s, sim_idx):
    ing = str(s.get('rzwyID'))
    cn = s.get('rzmc', '?')
    el = ELEM.get(int(s.get('rzsx', 1) if str(s.get('rzsx', '')).isdigit() else 1), ELEM[1])
    g = grade_of(s.get('rzpj'))
    ay, jn = skills_of(s)
    myst = ay[0] if ay else {'name': '【无】', 'des': ''}
    norm = jn.get('1', {'name': '【体术攻击】', 'des': 'Ataque padrão.'})
    chases, passives = [], []
    for idx in sorted(jn.keys(), key=lambda x: int(x)):
        if idx == '1':
            continue
        d = jn[idx]
        if re.search(r'追打\[', d['des']):
            tr = parse_states(d['des'])
            eff = caused_states(d['des'])
            times = 1
            mt = re.search(r'至多触发\[(\d+)\]次', d['des'])
            if mt:
                times = int(mt.group(1))
            chases.append({
                'skillId': f'{ing}_jn{idx}', 'name': f"【{d['name']}】", 'des': d['des'],
                'triggers': list(dict.fromkeys(tr)), 'effects': list(dict.fromkeys(eff)),
                'allEffects': list(dict.fromkeys(tr + eff)),
                'times': times,
            })
        else:
            passives.append({'name': f"【{d['name']}】", 'des': d['des']})
    tg = s.get('rzbq')
    tags = []
    if tg not in (None, ''):
        for part in str(tg).split(','):
            cn_t = TAG_CN.get(part.strip())
            if cn_t:
                tags.append(TAG_PT.get(cn_t, cn_t))
    stats = {
        'life': int(s.get('smpf', 80) or 80), 'attack': int(s.get('tspf', 80) or 80),
        'defense': int(s.get('fypf', 80) or 80), 'ninjutsu': int(s.get('rspf', 80) or 80),
        'resistance': int(s.get('kxpf', 80) or 80),
    }
    avatar = s.get('rztxID') or ''
    paint = s.get('jqlhID') or avatar
    role = 'Suporte' if any(x in json.dumps(passives + [myst], ensure_ascii=False) for x in ['回复', '减免']) else 'Ataque'
    return {
        'id': f'AD{sim_idx:04d}', 'ingameId': ing, 'name': cn, 'namePt': name_pt(cn),
        'grade': g, 'element': el[0], 'elementCn': el[1], 'elementIcon': el[2],
        'tags': tags, 'stats': stats,
        'mystic': {'skillId': f'{ing}_ay1', 'name': f"【{myst['name']}】", 'des': myst['des'],
                   'effects': caused_states(myst['des']), 'chakra': 20, 'cooldown': 3, 'entryCooldown': 0},
        'normal': {'skillId': f'{ing}_jn1', 'name': f"【{norm['name']}】", 'des': norm['des'],
                   'effects': caused_states(norm['des']), 'chakra': 0, 'cooldown': 0, 'entryCooldown': 0},
        'chases': chases, 'passives': passives,
        'summary': f"Lançado em {(s.get('rzsxsj') or '')[:10]} via {s.get('hqfs', '?')}. Papel: {role}.",
        'matches': [],
        'img': {'avatar': avatar, 'painting': paint},
    }

# tagList GBK → mapa num→CN
tb = open(f'{BASE}/research/tagList.json', 'rb').read().decode('gbk', 'ignore')
TAG_CN = json.loads(tb[tb.find('{'):tb.rfind('}') + 1]).get('rzbq', {})

# idempotência: remove addendum anterior antes de fundir (ids AD####)
items = [e for e in items if not str(e.get('id', '')).startswith('AD')]
have = {str(e['ingameId']) for e in items}

new_entries = []
missing = [i for i in station if i not in have]
missing.sort(key=lambda i: station[i].get('rzsxsj') or '', reverse=True)
for k, ing in enumerate(missing, 1):
    new_entries.append(build_entry(station[ing], k))

print('novos ninjas:', len(new_entries))
for e in new_entries[:8]:
    print('  +', e['ingameId'], e['grade'], e['element'], e['namePt'], '| chases:', len(e['chases']), '| passivas:', len(e['passives']))

merged = items + new_entries
json.dump(merged, open(f'{OUT}/ninjas.json', 'w'), ensure_ascii=False)
print('ninjas.json total:', len(merged))

# ---------- releases.json ----------
cal = json.load(open(f'{BASE}/research/release_calendar_full_0928.json'))
HOW_PT = {
    '忍界远征': 'Expedição Ninja (passe 令状)', '限定招募': 'Recrutamento Limitado (banner)',
    '活动招募': 'Recrutamento de Evento', '封印招募': 'Recrutamento do Selo (premium)',
    '封印招募获取': 'Recrutamento do Selo (premium)', '强忍降临': '强忍降临 (banner de força)',
    '传说降临-积分宝库获取': 'Descida Lendária — Cofre de Pontos', '远征战令': 'Passe da Expedição (战令)',
    '特惠礼包': 'Pacote Especial', '签到币兑换': 'Troca de Moeda de Check-in',
    '参与庆典活动获取': 'Evento de Celebração', '新春活动': 'Evento de Ano Novo',
    '竞技场赛季奖励': 'Recompensa de Temporada de Arena', '活动获取': 'Evento',
}
rel = []
for e in cal:
    how = e.get('how') or '?'
    rel.append({
        'id': e['id'], 'name': e['name'], 'namePt': name_pt(e['name']),
        'grade': grade_of(e.get('grade')), 'release': (e.get('release') or '')[:10],
        'how': how, 'howPt': HOW_PT.get(how, how), 'desc': e.get('desc') or '',
        'f2p': any(k in how for k in ['远征', '活动', '签到', '庆典', '新春', '竞技场', '战令']),
    })
rel.sort(key=lambda x: x['release'], reverse=True)
json.dump(rel, open(f'{OUT}/releases.json', 'w'), ensure_ascii=False)
print('releases.json:', len(rel), '| F2P-friendly:', sum(1 for r in rel if r['f2p']))
