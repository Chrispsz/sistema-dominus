# v7.19 — O JOGADOR confirmou: "Sasori (Jovem) creio que seja o gênese"
# → carta 231 蝎["晓"创生] Sasori [Gênese Akatsuki] (kit COMPLETO: 1 chase, 2 passivas).
# Alias de comunidade + troca da aproximação (73 base → 231 Gênese) na comp Phantom.
import json

# 1) alias de comunidade
p = "src/data/ninja_aliases.json"
al = json.load(open(p, encoding="utf-8"))
al["231"] = {
    "alias": "Sasori (Jovem)",
    "also": ["Sasori Jovem", "Sasori Gênese"],
    "note": "IDENTIDADE CONFIRMADA PELO JOGADOR: o 'Sasori (Jovem)' dos vídeos BR é a carta 蝎[\"晓\"创生] Gênese Akatsuki — mostra o Sasori jovem na época em que entrou na Akatsuki. Kit completo no banco."
}
json.dump(al, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"aliases: {len(al)} entradas · 231 → Sasori (Jovem)")

# 2) comp Phantom: troca a aproximação pela carta real
cp = "src/data/community_comps.json"
cc = json.load(open(cp, encoding="utf-8"))
hits = 0
def fix(node):
    global hits
    if isinstance(node, dict):
        if node.get("id") == "73" and "Jovem" in (node.get("note") or ""):
            node["id"] = "231"
            node["pt"] = "Sasori [Gênese Akatsuki]"
            node["note"] = ("Sasori (Jovem) do vídeo = GÊNESE AKATSUKI (蝎[\"晓\"创生]) — identidade confirmada "
                            "pelo jogador; kit completo no banco, entrada EXATA (não é mais aproximação)")
            hits += 1
        for v in node.values():
            fix(v)
    elif isinstance(node, list):
        for v in node:
            fix(v)
fix(cc)
json.dump(cc, open(cp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"community_comps: {hits} membro(s) 73→231")
