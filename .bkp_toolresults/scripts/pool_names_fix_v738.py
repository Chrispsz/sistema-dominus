# -*- coding: utf-8 -*-
# v7.38b — corrige chaves do pool que contêm '·': HOKU (土遁→Estilo Terra) roda
# ANTES de JUTSU em ptSkillName, então chaves com prefixo de elemento nunca casam.
# Transforma `元素·X: 'PT'` em `X: 'PT'` dentro do bloco do pool e reporta splicers.
import io, re

path = "src/lib/skillTranslate.ts"
s = io.open(path, encoding="utf-8").read()

start = s.find("// v7.38 — POOL DO JOGADOR")
end = s.find("}", s.find("坚毅: 'Resiliência'"))
assert start != -1 and end != -1
block = s[start:end]

# para cada chave com ·, mantém só o sufixo após o ÚLTIMO ·
def strip_prefix(m):
    key, val = m.group(1), m.group(2)
    if "·" in key:
        key = key.split("·")[-1]
    return f"  {key}: '{val}',"

new_block = re.sub(r"  ([^\n:·]+(?:·[^\n:·]+)*): '([^']+)',", strip_prefix, block)
# dedup: manter a última ocorrência de cada chave
seen = {}
lines = []
for ln in new_block.split("\n"):
    m = re.match(r"^  ([^:]+): '([^']*)',$", ln)
    if m:
        seen[m.group(1)] = ln
    else:
        lines.append(ln)
final = "\n".join(lines)
for k, ln in seen.items():
    final += "\n" + ln  # recoloca no fim (última versão vence)

s = s[:start] + final + s[end:]

# splicers remanescentes?
for probe in [" 斩: 'Golpe'", " 忍: ' Ninja'", " 刀: ' Lâmina'", " 攻击: 'Ataque'"]:
    if probe in s:
        s = s.replace(probe, "")
        print("splicer removido:", probe.strip())

io.open(path, "w", encoding="utf-8").write(s)
print("bloco do pool reescrito sem prefixos de elemento")
