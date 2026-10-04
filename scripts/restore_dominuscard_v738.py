# -*- coding: utf-8 -*-
# v7.38 — restaura DominusCard + TalentStrip (removidos por engano junto do TrustPanel)
# a partir do git HEAD, já com as correções: tooltips ptSkillDes e helper clean removido.
import io, subprocess

head = subprocess.run(
    ["git", "show", "HEAD:src/components/nol/dominus.tsx"],
    capture_output=True, text=True, check=True,
).stdout

start = head.find("function DominusCard(")
end = head.find("/** Total de slots de talento desbloqueados")
assert start != -1 and end != -1 and start < end
block = head[start:end]

# correções dentro do bloco restaurado
block = block.replace(
    'title={clean(list[chosen]?.des)}',
    "title={ptSkillDes(list[chosen]?.des || '')}",
)
block = block.replace(
    'title={`${clean(l.passivesA[cfg.passA]?.des)}\\n${clean(l.passivesB[cfg.passB]?.des)}`}',
    "title={`${ptSkillDes(l.passivesA[cfg.passA]?.des || '')}\\n${ptSkillDes(l.passivesB[cfg.passB]?.des || '')}`}",
)
block = block.replace("  const clean = (s?: string) => (s || '').replace(/[【】]/g, '')\n", "")

path = "src/components/nol/dominus.tsx"
src = io.open(path, encoding="utf-8").read()
anchor = "/** Total de slots de talento desbloqueados"
assert anchor in src and "function DominusCard(" not in src
src = src.replace(anchor, block + anchor)
io.open(path, "w", encoding="utf-8").write(src)
print("bloco restaurado:", len(block), "chars")
for probe in ["function DominusCard(", "function TalentStrip(", "clean(", "一定概率"]:
    print(f"  '{probe}' presente:", probe in src)
