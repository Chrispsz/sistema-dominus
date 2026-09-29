# v7.17-INVOCACOES-OK — preenche namePt/desPt das 12 invocações do banco.
# Mecânica de batalha JÁ estava completa (estados oficiais 30000053-56 do
# combo.js do jogo); aqui só traduzimos a apresentação para PT-BR.
import json

NAMES = {
    "1": ("Gato Ninja", "Shinobi Cat"),
    "2": ("Gamakichi", "Gamakichi"),
    "3": ("Lesma (Katsuyu)", "Katsuyu Pequena"),
    "4": ("Serpente Azul", "Aoda"),
    "5": ("Corvo", "Corvo"),
    "6": ("Cão Ninja", "Cão Ninja"),
    "7": ("Enma (Rei Macaco)", "Enma"),
    "8": ("Doki (Oni da Fúria)", "Doki"),
    "9": ("Tubarão (Same)", "Same"),
    "10": ("Kamaitachi", "Kamaitachi"),
    "11": ("Aranha", "Aranha"),
    "12": ("Salamandra (Sanshōuo)", "Sanshōuo"),
}

# 追打 = Persegue · 倒地 = Queda · 小浮空 = Pequeno Lançamento ·
# 大浮空 = Grande Lançamento · 击退 = Repulsão · 连击 = combos
DES_PT = {
    "1": "Persegue [Pequeno Lançamento], causa [20%] de dano e aplica [Queda].",
    "2": "Persegue [Pequeno Lançamento], causa [20%] de dano e aplica [Queda].",
    "3": "Persegue [Queda], causa [20%] de dano e aplica [Pequeno Lançamento].",
    "4": "Persegue [Repulsão], causa [20%] de dano e aplica [Pequeno Lançamento].",
    "5": "Persegue [Grande Lançamento], causa [20%] de dano e aplica [Pequeno Lançamento].",
    "6": "Persegue com [5 combos], causa [20%] de dano.",
    "7": "Persegue [Pequeno Lançamento], causa [25%] de dano e aplica [Queda].",
    "8": "Persegue [Queda], causa [25%] de dano e aplica [Pequeno Lançamento].",
    "9": "Persegue [Repulsão], causa [25%] de dano e aplica [Pequeno Lançamento].",
    "10": "Persegue [Grande Lançamento], causa [25%] de dano e aplica [Pequeno Lançamento].",
    "11": "Persegue com [10 combos], causa [25%] de dano em [2] alvos do esquadrão inimigo.",
    "12": "Persegue com [10 combos], causa [25%] de dano em [2] alvos do esquadrão inimigo.",
}

path = "src/data/pets.json"
pets = json.load(open(path, encoding="utf-8"))
assert len(pets) == 12, f"esperado 12 pets, veio {len(pets)}"
for p in pets:
    pt, _ = NAMES[p["id"]]
    p["namePt"] = pt
    p["desPt"] = DES_PT[p["id"]]
    # variantes intocadas: dados oficiais de batalha (trigger/effect) permanecem
json.dump(pets, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("pets.json atualizado:")
for p in pets:
    print(f"  {p['id']:>2} [{p['grade']}] {p['name']} → {p['namePt']}")
