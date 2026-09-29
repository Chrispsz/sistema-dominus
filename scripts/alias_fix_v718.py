# v7.18-auditoria — aliases BR das cartas que a comunidade chama por apelido.
# Auditoria VERIFICADA (não é chute):
#   "Fuka"  = 不风 AD0018 (kit completo no banco; chase NÃO existe no kit oficial
#             — a reação dela é 受到攻击时/ao ser atacada, não 追打/perseguição)
#   "Guran" = 红莲 AD0064 Guren (kit COMPLETO — 312/346; pelo estilo cristal)
#   "Sasori (Jovem)": NÃO existe no servidor-base CN (lista admin 343: só 蝎,
#             蝎[百机操演], 蝎[秽土转生], 蝎["晓"创生]) — aguarda print p/ mapear.
import json

path = "src/data/ninja_aliases.json"
al = json.load(open(path, encoding="utf-8"))

al["AD0018"] = {
    "alias": "Fūka",
    "also": ["Fuka", "Fuuka"],
    "note": "A 不风 do arco dos Guardiões do Daimyō — a comunidade BR chama de Fuka/Fūka. Kit completo no banco (chase não existe no kit oficial: a reação dela dispara AO SER ATACADA)."
}
al["AD0064"] = {
    "alias": "Guren",
    "also": ["Guran"],
    "note": "A 红莲 do arco do Três-Caudas (estilo cristal) — 'Guran' é a encurtação da comunidade BR. Kit COMPLETO no banco (SS)."
}

json.dump(al, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"ninja_aliases.json: {len(al)} entradas")
for k in ("AD0018", "AD0064"):
    print(f"  {k}: alias {al[k]['alias']} · also {al[k]['also']}")

# nota da comp Phantom sobre Sasori (Jovem) — reflete a auditoria
ccp = "src/data/community_comps.json"
cc = json.load(open(ccp, encoding="utf-8"))
def fix_members(node):
    hits = 0
    if isinstance(node, dict):
        if node.get("id") == "73" and "Jovem" in (node.get("note") or ""):
            node["note"] = ("o vídeo cita Sasori (Jovem) — essa variante NÃO existe no servidor-base CN "
                            "(só 蝎, 百机操演, 秽土转生 e “晓”创生); a base é a aproximação até o print mapear a carta exata")
            hits += 1
        for v in node.values():
            hits += fix_members(v)
    elif isinstance(node, list):
        for v in node:
            hits += fix_members(v)
    return hits
h = fix_members(cc)
json.dump(cc, open(ccp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"community_comps.json: {h} nota(s) atualizada(s)")
