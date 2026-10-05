# -*- coding: utf-8 -*-
# v7.38-MINIMAL — codemod dominus.tsx: remove TrustPanel/Doutrina/legenda do grid,
# corrige CJK residual e tooltips de talento.
import io, re, sys

path = "src/components/nol/dominus.tsx"
src = io.open(path, encoding="utf-8").read()
orig = src

# 1) remover função TrustPanel inteira (do comentário até antes do próximo /**)
start = src.find("/** 🛡️ COMO A SIMULAÇÃO FUNCIONA")
end = src.find("/** Total de slots de talento desbloqueados")
assert start != -1 and end != -1 and start < end, "marcadores TrustPanel não encontrados"
src = src[:start] + src[end:]

# 2) remover uso <TrustPanel />
src = src.replace("      <TrustPanel />\n", "")

# 3) remover card "Legenda de posições" (do comentário até o </Card> antes de </div>)
start = src.find("      {/* Legenda de posições */}")
assert start != -1, "legenda não encontrada"
end = src.find("    </div>\n  )\n}", start)
assert end != -1
src = src[:start] + src[end:]

# 4) CJK residual 一定概率
src = src.replace("se 一定概率 falhar", "se a chance falhar")

# 5) tooltips de talento: clean(des) -> ptSkillDes(des)
src = src.replace('title={clean(list[chosen]?.des)}', "title={ptSkillDes(list[chosen]?.des || '')}")
src = src.replace(
    'title={`${clean(l.passivesA[cfg.passA]?.des)}\\n${clean(l.passivesB[cfg.passB]?.des)}`}',
    "title={`${ptSkillDes(l.passivesA[cfg.passA]?.des || '')}\\n${ptSkillDes(l.passivesB[cfg.passB]?.des || '')}`}",
)

# 6) helper clean agora sem uso -> remover
src = src.replace("  const clean = (s?: string) => (s || '').replace(/[【】]/g, '')\n", "")

# 7) rodapé do VS Comunidade: cortar dev-note
src = src.replace(
    "Fonte: {sourceLabel} · nomes/mecânicas conforme os vídeos — calibração fina com prints do servidor continua aberta",
    "Fonte: {sourceLabel}",
)

io.open(path, "w", encoding="utf-8").write(src)
print("dominus.tsx:", len(orig), "->", len(src), "chars")
# verificação
for bad in ["TrustPanel", "Legenda de posições", "一定概率", "ROW_DESC", "ShieldCheck", "Doutrina"]:
    print(f"  resto '{bad}':", bad in src)
