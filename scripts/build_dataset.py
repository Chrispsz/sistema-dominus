#!/usr/bin/env python3
"""Build app-ready JSON datasets from official Naruto OL data.
Outputs: src/data/ninjas.json, leaders.json, pets.json, states.json"""
import json, re, os

BASE = '/home/z/my-project'
SRC = f'{BASE}/research/ninja_list_clean.json'
OUT = f'{BASE}/src/data'
os.makedirs(OUT, exist_ok=True)

BASE_NAMES = {
    '小南':'Konan','佩恩':'Pain','鸣人':'Naruto','宇智波鼬':'Itachi','迪达拉':'Deidara',
    '角都':'Kakuzu','佐助':'Sasuke','自来也':'Jiraiya','宇智波斑':'Madara','纲手':'Tsunade',
    '白':'Haku','蝎':'Sasori','凯':'Might Guy','飞段':'Hidan','水月':'Suigetsu',
    '大蛇丸':'Orochimaru','照美冥':'Mei Terumī','三船':'Mifune','奇拉比':'Killer Bee','天天':'Tenten',
    '团藏':'Danzō','萨姆依':'Samui','药师兜':'Kabuto Yakushi','半藏':'Hanzō','漩涡玖辛奈':'Kushina Uzumaki',
    '旗木卡卡西':'Kakashi Hatake','日向雏田':'Hinata Hyūga','矢仓':'Yagura','老紫':'Rōshi','羽高':'Utakata',
    '芙':'Fū','君麻吕':'Kimimaro','汉':'Han','猿飞日斩':'Hiruzen Sarutobi','卡卡西':'Kakashi',
    '静音':'Shizune','干柿鬼鲛':'Kisame Hoshigaki','佐井':'Sai','重吾':'Jūgo','青':'Ao',
    '弥彦':'Yahiko','宇智波止水':'Shisui Uchiha','大野木':'Ōnoki','黑土':'Kurotsuchi','赤土':'Akatsuchi',
    '长门':'Nagato','宇智波泉奈':'Izuna Uchiha','神秘面具男':'Homem Mascarado','我爱罗':'Gaara','手鞠':'Temari',
    '秋道丁座':'Chōza Akimichi','桃地再不斩':'Zabuza Momochi','李洛克':'Rock Lee','西瓜山河豚鬼':'Fuguki Suikazan',
    '银角':'Ginkaku','无梨甚八':'Jinin Akebino','罗砂':'Rasa','林檎雨由利':'Ringo Ameyuri','金角':'Kinkaku',
    '通草野饵人':'Jinpachi Munashi','无':'Mū','栗霰串丸':'Kushimaru Kuriarare','千手柱间':'Hashirama Senju',
    '鬼灯满月':'Mangetsu Hōzuki','二位由木人':'Yūgito Nii','黄土':'Kitsuchi','奈良鹿久':'Shikaku Nara',
    '惠比寿':'Ebisu','犬塚牙':'Kiba Inuzuka','夕日红':'Kurenai Yūhi','油女志乃':'Shino Aburame',
    '春野樱':'Sakura Haruno','勘九郎':'Kankurō','猿飞阿斯玛':'Asuma Sarutobi','艾':'A (Raikage)',
    '长十郎':'Chōjūrō','鬼灯幻月':'Gengetsu Hōzuki','野原琳':'Rin Nohara','宇智波带土':'Obito Uchiha',
    '天道':'Caminho Deva','御手洗红豆':'Anko Mitarashi','三代雷影':'Terceiro Raikage','水门':'Minato',
    '伊鲁卡':'Iruka','千手扉间':'Tobirama Senju','再不斩':'Zabuza','樱':'Sakura','雏田':'Hinata',
    '宁次':'Neji','李':'Rock Lee','牙':'Kiba','志乃':'Shino','井野':'Ino','丁次':'Chōji','鹿丸':'Shikamaru',
    '左近右近':'Sakon e Ukon','多由也':'Tayuya','次郎坊':'Jirōbō','漩涡博人':'Boruto Uzumaki',
    '梅塔尔·李':'Metal Lee','奈良鹿戴':'Shikadai Nara','笕堇':'Sumire Kakei','兜':'Kabuto','红豆':'Anko',
    '月光疾风':'Hayate Gekkō','鬼童丸':'Kidōmaru','森乃伊比喜':'Ibiki Morino','巳月':'Mitsuki',
    '天藏':'Yamato (Tenzo)','马基':'Baki','止水':'Shisui','大和':'Yamato','阿飞':'Tobi','千代':'Chiyo',
    '佐良娜':'Sarada Uchiha','宇智波信':'Shin Uchiha','蝶蝶':'Chōchō','香燐':'Karin','绝':'Zetsu',
    '达鲁伊':'Darui','希':'C','阿斯玛':'Asuma','红':'Kurenai','由木人':'Yūgito','波风水门':'Minato Namikaze',
    '疾风舞者':'Mestre do Vento','黑夜之刃':'Mestre do Raio','碧蓝之牙':'Mestre da Água',
    '红莲之瞳':'Mestre do Fogo','赤色岩拳':'Mestre da Terra',
    '鸣人[色诱术]':'Naruto (Sexy Jutsu)','鸣人[少年篇]':'Naruto (Jovem)','佐助[少年篇]':'Sasuke (Jovem)',
    '樱[少年篇]':'Sakura (Jovem)','鹿丸[少年篇]':'Shikamaru (Jovem)','丁次[少年篇]':'Chōji (Jovem)',
    '井野[少年篇]':'Ino (Jovem)','志乃[少年篇]':'Shino (Jovem)','牙[少年篇]':'Kiba (Jovem)',
    '雏田[少年篇]':'Hinata (Jovem)','宁次[少年篇]':'Neji (Jovem)','李[少年篇]':'Rock Lee (Jovem)',
    '天天[少年篇]':'Tenten (Jovem)','我爱罗[少年篇]':'Gaara (Jovem)','勘九郎[少年篇]':'Kankurō (Jovem)',
    '手鞠[少年篇]':'Temari (Jovem)','鸣人[螺旋丸]':'Naruto (Rasengan)','佐助[千鸟]':'Sasuke (Chidori)',
    '佐助[咒印]':'Sasuke (Selo Amaldiçoado)','鸣人[九尾查克拉]':'Naruto (Chakra da Kurama)',
    '鸣人[疾风传]':'Naruto (Shippuden)','樱[疾风传]':'Sakura (Shippuden)','佐助[疾风传]':'Sasuke (Shippuden)',
    '我爱罗[疾风传]':'Gaara (Shippuden)','勘九郎[疾风传]':'Kankurō (Shippuden)','手鞠[疾风传]':'Temari (Shippuden)',
    '天天[疾风传]':'Tenten (Shippuden)','李[疾风传]':'Rock Lee (Shippuden)','雏田[疾风传]':'Hinata (Shippuden)',
    '井野[疾风传]':'Ino (Shippuden)','兜[疾风传]':'Kabuto (Shippuden)','李[杜门]':'Rock Lee (Portão do Limite)',
    '凯[景门]':'Might Guy (Portão da Visão)','雏田[泳装]':'Hinata (Traje de Banho)',
    '手鞠[泳装]':'Temari (Traje de Banho)','静音[泳装]':'Shizune (Traje de Banho)',
    '红豆[圣诞]':'Anko (Natal)','红[和服]':'Kurenai (Kimono)','阿斯玛[和服]':'Asuma (Kimono)',
    '白[和服]':'Haku (Kimono)','蝎[百机操演]':'Sasori (100 Marionetes)','旗木卡卡西[神威】]':'Kakashi (Kamui)',
    '卡卡西[亲热天堂]':'Kakashi (Icha Icha)','卡卡西[暗部]':'Kakashi (ANBU)','鼬[暗部]':'Itachi (ANBU)',
    '千手柱间[初代火影]':'Hashirama (1º Hokage)','千手扉间[二代火影]':'Tobirama (2º Hokage)',
    '波风水门[四代火影]':'Minato (4º Hokage)','纲手[五代火影]':'Tsunade (5º Hokage)',
    '千代[十机近松之集]':'Chiyo (10 Marionetes Chikamatsu)','油女志乃[博人传]':'Shino (Boruto)',
    '笕堇[战斗装束]':'Sumire (Traje de Combate)','阿斯玛[飞燕]':'Asuma (Hien)',
    '鸣人[新年]':'Naruto (Ano Novo)','樱[新年]':'Sakura (Ano Novo)',
}

SUFFIX_MAP = {
    '秽土转生':'Edo Tensei','忍界大战':'Guerra Ninja','泳装':'Traje de Banho','疾风传':'Shippuden',
    '新年':'Ano Novo','“晓”创生':'Gênese Akatsuki','青年':'Jovem Adulto','仙人模式':'Modo Sábio',
    '少年':'Jovem','漂泊武士':'Samurai Errante','西装':'Terno','青蛙小队':'Esquadrão Sapo','和服':'Kimono',
    '木叶创立':'Fundação de Konoha','百豪之术':'Byakugō','九尾查克拉模式':'Modo Chakra Kurama',
    '夏装':'Traje de Verão','咒印状态二':'Selo Amaldiçoado Nv.2','须佐能乎':'Susanoo','鲛肌':'Samehada',
    '唐装':'Traje Tang','伊邪那岐':'Izanagi','五代风影':'5º Kazekage','大蛇':'Serpente','武士道':'Bushidō',
    '醉拳':'Punho Bêbado','断刀':'Espada Partida','六尾状态':'6 Caudas','四代雷影':'4º Raikage',
    '化妆舞会':'Baile de Máscaras','毁灭木叶':'Destruição de Konoha','晓袍':'Manto Akatsuki',
    '“晓”袍':'Manto Akatsuki','白面具':'Máscara Branca','三代火影':'3º Hokage','血红辣椒':'Pimenta Sangrenta',
    '三尾状态':'3 Caudas','仙子':'Fada','人间道':'Caminho Humano','畜生道':'Caminho Animal','天道':'Caminho Deva',
    '地狱道':'Caminho Inferno','修罗道':'Caminho Asura','圣诞':'Natal','饿鬼道':'Caminho Faminto',
    '晓':'Akatsuki','六尾人柱力':'Jinchūriki 6 Caudas','三尾人柱力':'Jinchūriki 3 Caudas','花嫁':'Noiva',
    '二尾人柱力':'Jinchūriki 2 Caudas','七尾人柱力':'Jinchūriki 7 Caudas','四尾人柱力':'Jinchūriki 4 Caudas',
    '五尾人柱力':'Jinchūriki 5 Caudas','鲛肌融合':'Fusão Samehada','水化之术':'Hidratação',
    '死司凭血':'Ritual Jashin','地怨虞':'Rancor da Terra','惊门':'Portão do Espanto','起爆黏土':'Argila Explosiva',
    '式纸之舞':'Dança do Papel',
}

STATES = {
    '30000053': {'cn':'倒地','pt':'Derrubado','short':'KD','kind':'move'},
    '30000054': {'cn':'小浮空','pt':'Flut. Baixa','short':'LF','kind':'move'},
    '30000055': {'cn':'大浮空','pt':'Flut. Alta','short':'HF','kind':'move'},
    '30000056': {'cn':'击退','pt':'Repulsão','short':'RP','kind':'move'},
    '40000101': {'cn':'点燃','pt':'Ignição','short':'IG','kind':'dot'},
    '40000102': {'cn':'中毒','pt':'Veneno','short':'PS','kind':'dot'},
    '40000201': {'cn':'目盲','pt':'Cegueira','short':'BL','kind':'debuff'},
    '40000202': {'cn':'麻痹','pt':'Paralisia','short':'PA','kind':'debuff'},
    '40000203': {'cn':'封穴','pt':'Selo de Chakra','short':'SC','kind':'control'},
    '40000204': {'cn':'睡眠','pt':'Sono','short':'SL','kind':'control'},
    '40000205': {'cn':'定身','pt':'Imobilizado','short':'IM','kind':'control'},
    '40000206': {'cn':'混乱','pt':'Confusão','short':'CF','kind':'control'},
    '40000301': {'cn':'标记','pt':'Marcado','short':'MK','kind':'debuff'},
    '40000302': {'cn':'虚弱','pt':'Fraqueza','short':'WK','kind':'debuff'},
    '40000303': {'cn':'减速','pt':'Lentidão','short':'SD','kind':'debuff'},
    'combo10':  {'cn':'10连击','pt':'Combo 10 hits','short':'C10','kind':'combo'},
}
STATE_BY_CN = {v['cn']: k for k, v in STATES.items()}

ELEMENTS = {
    '101': {'cn':'水','pt':'Água','icon':'💧'}, '102': {'cn':'火','pt':'Fogo','icon':'🔥'},
    '103': {'cn':'风','pt':'Vento','icon':'🌪️'}, '104': {'cn':'雷','pt':'Raio','icon':'⚡'},
    '105': {'cn':'土','pt':'Terra','icon':'🪨'},
    '水': {'cn':'水','pt':'Água','icon':'💧'}, '火': {'cn':'火','pt':'Fogo','icon':'🔥'},
    '风': {'cn':'风','pt':'Vento','icon':'🌪️'}, '雷': {'cn':'雷','pt':'Raio','icon':'⚡'},
    '土': {'cn':'土','pt':'Terra','icon':'🪨'},
}
TAGS = {
    '1':'Konoha','2':'Técnicas Secretas','3':'Selo Amaldiçoado','5':'Portador de Espada','6':'Akatsuki',
    '7':'Névoa (Kiri)','8':'Nuvem (Kumo)','9':'Jinchūriki','11':'Areia (Suna)','12':'Som (Oto)',
    '15':'Pedra (Iwa)','19':'Uzushio','20':'Kage','21':'ANBU','22':'Kekkei Genkai','27':'Clã Uchiha',
    '28':'Nova Geração',
}

def clean(s):
    if s is None: return ''
    return str(s).replace('\t','').replace('\r','').strip()

def split_states(raw):
    if not raw: return []
    s = clean(raw).replace('\n','|')
    parts = []
    for p in s.split('|'):
        p = p.strip()
        if not p or p == '??': continue
        if re.fullmatch(r'(?:[34]000\d{4}){2,}', p):
            for i in range(0, len(p), 8): parts.append(p[i:i+8])
        elif re.fullmatch(r'\d{8}', p):
            parts.append(p)
        else:
            for cn, sid in STATE_BY_CN.items():
                if cn in p and sid not in parts: parts.append(sid)
    out = []
    for p in parts:
        if p not in out: out.append(p)
    return out

def states_from_des(des):
    if not des: return []
    out = []
    for m in re.finditer(r'[\[【]([^\]】]+)[\]】]', des):
        content = m.group(1)
        for cn, sid in STATE_BY_CN.items():
            if cn in content and sid not in out and sid != 'combo10':
                out.append(sid)
    return out

def trigger_from_des(des):
    if not des: return []
    out = []
    for m in re.finditer(r'追打\[([^\]]+)\]', des):
        c = m.group(1)
        if '连击' in c:
            if 'combo10' not in out: out.append('combo10')
            continue
        for cn, sid in STATE_BY_CN.items():
            if cn in c and sid not in out: out.append(sid)
    return out

def parse_note(note):
    if not note: return {}
    res = {}
    m = re.search(r'消耗查克拉[：:](\d+)', note)
    if m: res['chakra'] = int(m.group(1))
    m = re.search(r'冷却回合[：:](\d+)', note)
    if m: res['cooldown'] = int(m.group(1))
    m = re.search(r'进场冷却[：:](\d+)', note)
    if m: res['entryCooldown'] = int(m.group(1))
    return res

def translate_name(cn_name):
    name = clean(cn_name)
    if name in BASE_NAMES: return BASE_NAMES[name]
    m = re.match(r'^(.*?)(?:[【\[](.*?)[】\]])?\s*$', name)
    base = clean(m.group(1)).rstrip() if m else name
    suf = m.group(2) if m else None
    if base in BASE_NAMES:
        base_pt = BASE_NAMES[base]
    elif f'{base}\t' in BASE_NAMES:
        base_pt = BASE_NAMES[f'{base}\t']
    else:
        base_pt = base.strip()
    if suf:
        sfx = SUFFIX_MAP.get(suf.strip(), suf.strip())
        return f'{base_pt} [{sfx}]'
    return base_pt

def img_urls(nid):
    return {
        'avatar': f'https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/{nid}/avatar.png',
        'painting': f'https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/{nid}/painting-3.png',
    }

def stat_int(v, dflt=70):
    try: return int(clean(v))
    except: return dflt

def build_chases(n, prefix=''):
    """Build chase list for a ninja (non-leader) using attack arrays + descriptions."""
    p = prefix
    aids = [a.strip() for a in clean(n.get('attack_skill_id')).split('|') if a.strip()]
    astate = [a.strip() for a in clean(n.get('attack_state')).replace('\n','|').split('|') if a.strip()]
    aeff = [a.strip() for a in clean(n.get('attack_effect')).replace('\n','|').split('|') if a.strip()]
    atimes = [a.strip() for a in clean(n.get('attack_times')).replace('\n','|').split('|') if a.strip()]
    by_skill = {}
    for idx, aid in enumerate(aids):
        by_skill[aid] = {
            'triggers': split_states(astate[idx]) if idx < len(astate) else [],
            'effects': split_states(aeff[idx]) if idx < len(aeff) else [],
            'times': (int(atimes[idx]) if idx < len(atimes) and atimes[idx].isdigit() else 1),
        }
    chases = []
    for i in range(3, 7):
        nm = clean(n.get(f'skill_{i}{p}_name') or n.get(f'skill_{i}{p}name'))
        des = clean(n.get(f'skill_{i}{p}_des') or n.get(f'skill_{i}{p}des'))
        sid = clean(n.get(f'skill_{i}{p}_id'))
        if not des or not sid: continue
        rec = by_skill.get(sid)
        is_chase = '追打' in des
        if is_chase:
            trig = trigger_from_des(des)
            eff_all = states_from_des(des)
            move_eff = [e for e in eff_all if STATES.get(e,{}).get('kind')=='move' and e not in trig]
            m = re.search(r'至多\[(\d+)\]次', des)
            times = int(m.group(1)) if m else 1
            # descrição é a fonte da verdade p/ gatilho; arrays como fallback
            final_trig = trig if trig else (rec['triggers'] if rec else [])
            arr_eff = [e for e in (rec['effects'] if rec else []) if e not in final_trig]
            entry = {
                'skillId': sid, 'name': nm, 'des': des,
                'triggers': final_trig,
                'effects': (arr_eff if arr_eff else move_eff),
                'allEffects': eff_all, 'times': (rec['times'] if rec and rec['times'] > 1 else times),
            }
            if entry['triggers']: chases.append(entry)
        elif rec and rec['triggers']:
            eff_all = states_from_des(des)
            arr_eff = [e for e in rec['effects'] if e not in rec['triggers']]
            chases.append({'skillId': sid, 'name': nm, 'des': des, 'triggers': rec['triggers'],
                           'effects': arr_eff or [e for e in eff_all if STATES.get(e,{}).get('kind')=='move' and e not in rec['triggers']],
                           'allEffects': eff_all, 'times': rec['times']})
    return chases

def stat_block(n):
    return {'life': stat_int(n.get('attr_life')), 'attack': stat_int(n.get('attr_body')),
            'defense': stat_int(n.get('attr_defense')), 'ninjutsu': stat_int(n.get('attr_ninjutsu')),
            'resistance': stat_int(n.get('attr_resistance'))}

def common_fields(n):
    nid = clean(n.get('id')); name_cn = clean(n.get('name'))
    prop = clean(n.get('property'))
    el = ELEMENTS.get(prop, {'cn':'?','pt':'Neutro','icon':'○'})
    tags = []
    for t in clean(n.get('ninja_tags')).split('|'):
        t = t.strip()
        if t in TAGS: tags.append(TAGS[t])
    return nid, name_cn, el, tags

ninjas = json.load(open(SRC))
out_ninjas = []
out_leaders = []
unknown_tags = set()

# ---------------- Non-leader ninjas ----------------
for n in ninjas:
    if clean(n.get('available_Protagonist')) == '1': continue
    nid, name_cn, el, tags = common_fields(n)
    if not nid or not name_cn: continue
    grade = clean(n.get('game_grade')) or 'B'
    for t in clean(n.get('ninja_tags')).split('|'):
        t = t.strip()
        if t and t not in TAGS: unknown_tags.add(t)
    chases = build_chases(n)
    m_name = clean(n.get('skill_1_name')); m_des = clean(n.get('skill_1_des')); m_id = clean(n.get('skill_1_id'))
    m_eff = split_states(n.get('upanishad_effect'))
    if not m_eff:
        m_eff = [e for e in states_from_des(m_des) if STATES.get(e,{}).get('kind') in ('move','control')]
    m_meta = parse_note(n.get('note1'))
    n_name = clean(n.get('skill_2_name')); n_des = clean(n.get('skill_2_des')); n_id = clean(n.get('skill_2_id'))
    n_eff = split_states(n.get('normal_effect'))
    if not n_eff:
        n_eff = [e for e in states_from_des(n_des) if STATES.get(e,{}).get('kind')=='move']
    passives = []
    for i in range(4, 7):
        p_name = clean(n.get(f'skill_{i}_name')); p_des = clean(n.get(f'skill_{i}_des')); p_id = clean(n.get(f'skill_{i}_id'))
        if p_name and p_des and '追打' not in p_des:
            passives.append({'name': p_name, 'des': p_des, 'skillId': p_id})
    out_ninjas.append({
        'id': nid, 'ingameId': clean(n.get('ingame_id')), 'name': name_cn,
        'namePt': translate_name(name_cn), 'grade': grade,
        'element': el['pt'], 'elementCn': el['cn'], 'elementIcon': el['icon'], 'tags': tags,
        'stats': stat_block(n),
        'mystic': {'name': m_name, 'des': m_des, 'skillId': m_id, 'effects': m_eff, **m_meta},
        'normal': {'name': n_name, 'des': n_des, 'skillId': n_id, 'effects': n_eff},
        'chases': chases, 'passives': passives,
        'summary': clean(n.get('introduction')).replace('\n',' ')[:400],
        'matches': [clean(n.get(f'match_ninja_{k}')) for k in (1,2,3) if clean(n.get(f'match_ninja_{k}'))],
        'img': img_urls(nid),
    })

# ---------------- Leaders (5 mains with skill variants) ----------------
LEADER_IMG = {
    '62':'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-t.png',
    '63':'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-l.png',
    '64':'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-s.png',
    '65':'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-f.png',
    '66':'https://game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-h.png',
}
for n in ninjas:
    if clean(n.get('available_Protagonist')) != '1': continue
    nid, name_cn, el, tags = common_fields(n)
    mystics, normals, chases_v, passives_a, passives_b = [], [], [], [], []
    for j in (1,2,3):
        # mystic variant
        m_name = clean(n.get(f'skill_1_{j}_name')); m_des = clean(n.get(f'skill_1_{j}_des')); m_id = clean(n.get(f'skill_1_{j}_id'))
        m_note = clean(n.get(f'skill_1_{j}_note'))
        eff = split_states(n.get(f'upanishad_effect1_{j}'))
        if not eff: eff = [e for e in states_from_des(m_des) if STATES.get(e,{}).get('kind') in ('move','control')]
        mystics.append({'name': m_name, 'des': m_des, 'skillId': m_id, 'effects': eff, **parse_note(m_note or n.get('note1'))})
        # normal variant
        nm_name = clean(n.get(f'skill_2_{j}_name')); nm_des = clean(n.get(f'skill_2_{j}_des')); nm_id = clean(n.get(f'skill_2_{j}_id'))
        eff = split_states(n.get(f'normal_effect2_{j}') or n.get(f'normal_effect_2_{j}'))
        if not eff: eff = [e for e in states_from_des(nm_des) if STATES.get(e,{}).get('kind')=='move']
        normals.append({'name': nm_name, 'des': nm_des, 'skillId': nm_id, 'effects': eff})
        # chase variant (use official attack arrays keyed by skill id)
        c_name = clean(n.get(f'skill_3_{j}_name')); c_des = clean(n.get(f'skill_3_{j}_des')); c_id = clean(n.get(f'skill_3_{j}_id'))
        aids = [a.strip() for a in clean(n.get('attack_skill_id')).split('|') if a.strip()]
        astate = [a.strip() for a in clean(n.get('attack_state')).replace('\n','|').split('|') if a.strip()]
        aeff = [a.strip() for a in clean(n.get('attack_effect')).replace('\n','|').split('|') if a.strip()]
        atimes = [a.strip() for a in clean(n.get('attack_times')).replace('\n','|').split('|') if a.strip()]
        arr = {}
        for idx, aid in enumerate(aids):
            arr[aid] = ({'triggers': split_states(astate[idx]) if idx < len(astate) else [],
                         'effects': split_states(aeff[idx]) if idx < len(aeff) else [],
                         'times': (int(atimes[idx]) if idx < len(atimes) and atimes[idx].isdigit() else 1)})
        rec = arr.get(c_id, {})
        des_trig = trigger_from_des(c_des)
        trig = des_trig if des_trig else (rec.get('triggers') or [])
        eff = states_from_des(c_des)
        move_eff = [e for e in eff if STATES.get(e,{}).get('kind')=='move' and e not in trig]
        arr_eff = [e for e in (rec.get('effects') or []) if e not in trig]
        m = re.search(r'至多\[(\d+)\]次', c_des)
        chases_v.append({'name': c_name, 'des': c_des, 'skillId': c_id, 'triggers': trig, 'effects': arr_eff or move_eff,
                         'allEffects': eff, 'times': (rec.get('times') if rec.get('times',1) > 1 else (int(m.group(1)) if m else 1))})
        # passives slot A (skill_4_j) and B (skill_5_j)
        for slot, plist in ((4, passives_a), (5, passives_b)):
            p_name = clean(n.get(f'skill_{slot}_{j}_name') or n.get(f'skill_{slot}_{j}name'))
            p_des = clean(n.get(f'skill_{slot}_{j}_des') or n.get(f'skill_{slot}_{j}des'))
            if p_name and p_des:
                plist.append({'name': p_name, 'des': p_des})
    out_leaders.append({
        'id': nid, 'ingameId': clean(n.get('ingame_id')), 'name': name_cn,
        'namePt': translate_name(name_cn), 'grade': 'S',
        'element': el['pt'], 'elementCn': el['cn'], 'elementIcon': el['icon'], 'tags': tags,
        'stats': stat_block(n),
        'intro': clean(n.get('introduction')).replace('\n',' ')[:400],
        'mystics': mystics, 'normals': normals, 'chases': chases_v,
        'passivesA': passives_a, 'passivesB': passives_b,
        'img': {'avatar': img_urls(nid)['avatar'], 'painting': LEADER_IMG.get(nid, img_urls(nid)['painting'])},
    })

# ---------------- Pets ----------------
raw = open(f'{BASE}/research/tls_list_raw.json','rb').read().decode('utf-8')
m = re.search(r'getTlsList\((.*)\);?\s*$', raw, re.S)
pets = json.loads(m.group(1))
out_pets = []
for p in pets:
    astate = [a.strip() for a in clean(p.get('attack_state')).replace('\n','|').split('|') if a.strip()]
    aeff = [a.strip() for a in clean(p.get('attack_effect')).replace('\n','|').split('|') if a.strip()]
    variants = []
    des = clean(p.get('skill_1_des'))
    for idx in range(max(len(astate), len(aeff), 1)):
        trig = split_states(astate[idx]) if idx < len(astate) else []
        eff = split_states(aeff[idx]) if idx < len(aeff) else []
        variants.append({'triggers': trig, 'effects': eff})
    out_pets.append({'id': clean(p.get('id')), 'name': clean(p.get('name')), 'grade': clean(p.get('game_grade')),
                     'namePt': clean(p.get('name')), 'des': des, 'variants': variants})

# ---------------- Dedupe + Write outputs ----------------
seen_ids = set()
deduped = []
for x in out_ninjas:
    if x['id'] in seen_ids:
        continue
    seen_ids.add(x['id'])
    deduped.append(x)
out_ninjas = deduped

with open(f'{OUT}/ninjas.json','w',encoding='utf-8') as f:
    json.dump(out_ninjas, f, ensure_ascii=False)
with open(f'{OUT}/leaders.json','w',encoding='utf-8') as f:
    json.dump(out_leaders, f, ensure_ascii=False)
with open(f'{OUT}/pets.json','w',encoding='utf-8') as f:
    json.dump(out_pets, f, ensure_ascii=False)
with open(f'{OUT}/states.json','w',encoding='utf-8') as f:
    json.dump(STATES, f, ensure_ascii=False)

print(f'Ninjas: {len(out_ninjas)}, Leaders: {len(out_leaders)}, Pets: {len(out_pets)}')
print('Unknown tags:', unknown_tags)
chase_n = sum(1 for x in out_ninjas if x['chases'])
print(f'Ninjas with chases: {chase_n}')
import statistics
tl = [len(x['chases']) for x in out_ninjas]
print('Chase count distribution:', {k: tl.count(k) for k in set(tl)})
# sanity samples
for x in out_ninjas:
    if x['name'] == '鸣人【西装】':
        print('SAMPLE Naruto suit:', json.dumps({k: x[k] for k in ['namePt','mystic','normal','chases']}, ensure_ascii=False)[:600])
for x in out_leaders:
    print('LEADER', x['id'], x['namePt'], '| mystics:', [m['name'] for m in x['mystics']], '| chases:', [(c['name'], c['triggers'], c['effects']) for c in x['chases']])
