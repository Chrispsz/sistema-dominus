#!/usr/bin/env python3
# ============================================================
# DOMINUS — construtor do META_COMPS (composições da comunidade
# por modo REAL do jogo, com padrões extraídos de minerações).
# ANTI-FAKE: todo membro é resolvido contra ninjas.json por namePt
# (match exato ou prefixo antes de "("). Não resolvido = excluído.
# Fonte: buscas CN (9game/17173/taptap/ali213/hyrzol oficial) do dia
# + vereditos do intel.json. Atualizado pela task meta-study.
# ============================================================
import json, re, sys

NINJAS = json.load(open('src/data/ninjas.json'))
LEADERS = json.load(open('src/data/leaders.json'))

def find(namePt):
    """Resolve namePt → ninja (exato ou prefixo antes de '(' / '[')."""
    n = next((x for x in NINJAS if x['namePt'] == namePt), None)
    if n: return n
    base = re.split(r'\s*[(\[]', namePt)[0].strip()
    cands = [x for x in NINJAS if x['namePt'].split(' (')[0].split(' [')[0].strip() == base]
    # preferir maior grau (SS > S > A > B) — se ambíguo, a variante mais forte
    order = {'SS': 0, 'S': 1, 'A': 2, 'B': 3}
    cands.sort(key=lambda x: order.get(x['grade'], 9))
    return cands[0] if cands else None

def find_leader(namePt):
    return next((x for x in LEADERS if x['namePt'] == namePt), None)

MODES = [
  {
    "id": "fenji", "cn": "斗祭战场 / 竞技场", "pt": "PvP de Temporada (斗祭) e Arena",
    "why": "Burst no primeiro turno e foco no núcleo inimigo: matar o carry adversário antes da 2ª rodada vale mais que cadeia longa.",
    "patterns": [
      "Foco no BACKROW inimigo com ataque manual (guia oficial): matar o core adversário reduz o dano recebido pela metade",
      "Iniciativa (手位) decide: quem age primeiro com interrupção (打断) trava a mística inimiga",
      "Anti-ressurreição e dispersão de buff (驱散) são ouro contra comps de tanque",
    ],
    "comps": [
      {"name": "Tubarão Anti-Madara", "leader": "Mestre do Fogo", "members": ["Killer Bee [Samehada]"],
       "why": "Comps de dano puro (shark) são das poucas que superam Madara com despertar; Fogo na 2ª posição bloqueia ressurreição inimiga",
       "src": "ali213 4YX 组织战攻略", "confidence": "padrão validado"},
    ],
  },
  {
    "id": "fengrao", "cn": "丰饶之间", "pt": "Salão da Abundância (diárias: ouro/exp/幻象)",
    "why": "Janela de 5 rodadas contra alvo único/chefe: maximizar NÚMERO de ações por rodada (refresh de habilidade > cadeia tradicional).",
    "patterns": [
      "Vento (风主) com refresh: recastar 镰鼬/skill do carry multipliicata o dano dentro das 5 rodadas",
      "Unidades de alta frequência de ataque normal (小胡子/mechanics de multi-hit) são o core do '打猫' (bater no gato)",
      "Cadeias importam MENOS que repetição de mística: o chefe não persegue, só recebe",
      "Água (碧蓝之牙) brilha aqui (exp/幻象试炼) mesmo sendo fraca em PvP — valor é por cenário",
    ],
    "comps": [
      {"name": "Loop do Gato (打猫)", "leader": "Mestre do Vento", "members": ["Deidara [Gênese Akatsuki]"],
       "why": "Refresh da mística do carry de alto dano a cada rodada = teto de dano nas 5 rodadas; 晓创生迪达拉 é o carry citado na comunidade",
       "src": "9game/douyin 丰饶之间打猫", "confidence": "padrão validado"},
      {"name": "Vapor do Han (五尾汉)", "leader": "Mestre do Fogo", "members": ["Han [Jinchūriki 5 Caudas]", "Deidara [Gênese Akatsuki]"],
       "why": "汉[五尾人柱力] é '丰饶之间必备忍者' (guia v3.74 + Bilibili 零氪党): a mística 沸遁 dá 追打次数+1 e 连击率+20% ao time TODO round (Main Fogo 红莲绽放 alimenta 40 de chakra), a passiva 五山跳 libera 200% em TODO o campo por rodada limpando escudos — o volume de cadeia é o que converte em dinheiro",
       "src": "9game v3.74 + Bilibili BV1cX4y1G7qs + 激战九尾 2024-04", "confidence": "multi-fonte"},
    ],
  },
  {
    "id": "zuzhizhan", "cn": "组织战 / 公会战", "pt": "Guerra de Organização (GGN)",
    "why": "Batalhas de desgaste com revives: sobrevivência + controle de área vencem mais que burst.",
    "patterns": [
      "Proteger aliados vem ANTES de dano (guia 水主组织战): tanque/cura decidem o mapa",
      "Posição do Main importa para bloquear ressurreição e proteger o carry",
      "Organizações ativas usam comps de 通灵兽追打 (invocação encadeando perseguições do time)",
    ],
    "comps": [],
  },
  {
    "id": "renkao", "cn": "忍者考试", "pt": "Exame Ninja / Chefes",
    "why": "Alvo único sem limite de rodadas: a maior cadeia de perseguições possível vence.",
    "patterns": [
      "Cadeia máxima no alvo único (chases que se auto-alimentam como Chiyo 10 Marionetes)",
      "Veneno/Ignição escalam em lutas longas",
      "ÓTIMA em área é desperdício: tudo focado no boss",
    ],
    "comps": [
      {"name": "Névoa Sangrenta do Exame", "leader": "Mestre da Água", "members": ["Zabuza", "Sakura (Jovem)"],
       "why": "Loop Repulsão↔Flutuação multiplica golpes no chefe + cura para aguentar as fases",
       "src": "clássico CN validado fio a fio no banco", "confidence": "comprovado"},
    ],
  },
  {
    "id": "tonglin", "cn": "通灵兽试训", "pt": "Treino de Invocações (diária de pet)",
    "why": "O chefe testa o uso da invocação: comps que encadeiam com o pet rendem mais pontos.",
    "patterns": [
      "A invocação abre estados de cadeia extras: escolha pets cujos gatilhos casam com os chases do time",
      "Pontuação recompensa terminar rodadas com a cadeia mais longa possível",
    ],
    "comps": [],
  },
  {
    "id": "douji", "cn": "斗祭战场", "pt": "Batalha 斗祭 (PvP ranqueado de temporada)",
    "why": "Formato BO3 com meta congelado por temporada: counter-pick contra as 3-4 comps dominantes da temporada.",
    "patterns": [
      "Prepare 2-3 comps com respostas DIFERENTES: uma anti-burst, uma anti-tanque, uma de controle",
      "Dispersão (驱散) e interrupção são os counter-picks universais",
    ],
    "comps": [],
  },
]

out = {"updatedAt": "2026-09-28", "source": "mineração web + intel oficial; mantida pela task meta-study (diário 20:30 BRT)", "modes": []}
unresolved = []
for m in MODES:
    mm = dict(m)
    comps = []
    for c in m.get("comps", []):
        lead = find_leader(c["leader"]) if c.get("leader") else None
        mem = []
        ok = bool(lead)
        for name in c.get("members", []):
            n = find(name)
            if n: mem.append({"id": n["id"], "namePt": n["namePt"], "grade": n["grade"]})
            else: ok = False; unresolved.append(f'{m["id"]}: {name}')
        if ok and lead:
            comps.append({**c, "leaderId": lead["id"], "leaderPt": lead["namePt"], "members": mem})
        else:
            unresolved.append(f'{m["id"]}: comp "{c["name"]}" excluída (membro não resolvido)')
    mm["comps"] = comps
    out["modes"].append(mm)

json.dump(out, open('src/data/meta_comps.json', 'w'), ensure_ascii=False, indent=1)
n_comps = sum(len(m["comps"]) for m in out["modes"])
print(f"✓ meta_comps.json: {len(out['modes'])} modos, {n_comps} comps resolvidas")
if unresolved: print("⚠ não resolvidos (excluídos por anti-fake):", unresolved)
