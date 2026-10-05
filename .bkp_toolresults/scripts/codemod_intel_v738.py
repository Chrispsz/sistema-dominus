# -*- coding: utf-8 -*-
# v7.38-MINIMAL — codemod intel.tsx: remove blocos de dev-log (telas absorvidas,
# calibração, auto-derivação), traduz CN residual e mantém horários/ferramentas.
import io

path = "src/components/nol/intel.tsx"
src = io.open(path, encoding="utf-8").read()
orig = src


def cut(src, start_marker, end_marker, include_end=True):
    """Remove do start_marker até end_marker (inclusive, por padrão)."""
    i = src.find(start_marker)
    assert i != -1, f"start não achado: {start_marker[:60]!r}"
    j = src.find(end_marker, i)
    assert j != -1, f"end não achado: {end_marker[:60]!r}"
    if include_end:
        j += len(end_marker)
    return src[:i] + src[j:]


# ---- 1) blocos de dev-log FORA ----
src = cut(src, "          {petTrials && (", "n\u00edveis de dificuldade al\u00e9m do 5.</p>\n            </div>\n          )}\n")
src = cut(src, "          {summonsInfo && (", "entra no k da conta.</p>\n            </div>\n          )}\n")
src = cut(src, "          {chainCalib && (\n            <div className=\"rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 mb-3\">\n              <p className=\"text-[11px] font-semibold text-emerald-200 mb-1\">\U0001f9e9 AUTO-DERIVA\u00c7\u00c3O", "59 EXTREMO do Gato (cosm\u00e9tico).</p>\n            </div>\n          )}\n")
src = cut(src, "          {comboDeriv && (", "batalha real muda (cadeia 15 vs 10 elos).</p>\n            </div>\n          )}\n")
src = cut(src, "          {chainCalib && (", "chainCalib.revisar.join(' \u00b7 ')}.</p>\n            </div>\n          )}\n")

# ---- 2) progressão: eixos teóricos / invariância / printCalibration FORA ----
src = cut(src, "          {meta.progressao.growthAxes && meta.progressao.growthAxes.length > 0 && (", "            </>\n          )}\n")
src = cut(src, "          {meta.progressao.invariance && (", "{meta.progressao.invariance}</p>\n          )}\n")
src = cut(src, "          {meta.progressao.printCalibration && (", "{meta.progressao.printCalibration}</p>\n          )}\n")

# ---- 3) curva do Gato: mantém HP pills, corta prosa dev-log, traduz rótulos ----
src = src.replace(
    "\U0001f4ca CURVA DOS CHEFES — GATO ABSORVIDO",
    "\U0001f4ca HP real dos chefes — Gato do Dinheiro",
)
src = src.replace(
    "\U0001f4c8 HP REAL (pack 2, 29/09) — o alvo da r\u00e9gua:",
    "HP real — o alvo da régua:",
)
src = cut(src, '              <p className="text-[11px] text-amber-100/85 leading-relaxed">\U0001f431 Menu (29/09):', "东珠 +20%/+100%.</p>\n")
src = cut(src, '              <p className="text-[10px] text-amber-100/60 leading-relaxed">37 \u00e9 aritm\u00e9tica limpa', "220k = HP inicial).</p>\n")
src = cut(src, '              <p className="text-[11px] text-amber-100/85 leading-relaxed">\u2696\ufe0f Escala absoluta:', "2964.2万.</p>\n")
src = cut(src, '              <p className="text-[11px] text-amber-100/60 leading-relaxed">\u23f3 FALTA:', "viabilidade absoluta (turnos até matar).</p>\n")
src = src.replace("{k === 'infinito' ? '无限' : '炼狱'}", "{k === 'infinito' ? 'Infinito' : 'Purgat\u00f3rio'}")

# ---- 4) traduções CDKeys / caminho de menus ----
src = src.replace(
    "Códigos nascem SÓ no canal oficial do WeChat (火影忍者忍者新世代) após cada manutenção",
    "Códigos nascem SÓ no canal oficial do WeChat (Naruto OL: Nova Geração Ninja) após cada manutenção",
)
src = src.replace(
    "Benefícios (福利) → Centro de Trocas (兑换中心)",
    "Benefícios → Centro de Trocas",
)

# ---- 5) nomes CN do calendário / wave nova FORA (PT já está lá) ----
src = src.replace('                <span className="text-[10px] text-zinc-500">{e.cn}</span>\n', "")
src = src.replace('                  <span className="text-[10px] text-zinc-500">{n.cn}</span>\n', "")

# ---- 6) imports/consts sem uso ----
src = src.replace("import chainCalibJson from '@/data/chain_calibration.json'\n", "")
src = src.replace("import talentDerivationsJson from '@/data/talent_derivations.json'\n", "")
src = src.replace("import comboDerivJson from '@/data/combo_derivations.json'\n", "")
src = cut(src, "  const chainCalib = chainCalibJson", "\n", include_end=False)
src = cut(src, "  const derivations = talentDerivationsJson", "\n", include_end=False)
src = cut(src, "  const comboDeriv = comboDerivJson", "\n", include_end=False)
src = cut(src, "  const petTrials = (bossProgressionJson", "\n", include_end=False)
src = cut(src, "  const summonsInfo = (bossProgressionJson", "\n", include_end=False)
src = src.replace(
    "  const gatoCurve = (bossProgressionJson as { gato?: Record<string, unknown>; petTrials?: Record<string, unknown>; summons?: Record<string, unknown> }).gato\n",
    "  const gatoCurve = (bossProgressionJson as { gato?: Record<string, unknown> }).gato\n",
)

io.open(path, "w", encoding="utf-8").write(src)
print("intel.tsx:", len(orig), "->", len(src), "chars")
for bad in ["petTrials", "summonsInfo", "chainCalib", "comboDeriv", "derivations", "growthAxes",
            "invariance", "printCalibration", "火影", "福利", "兑换中心", "无限", "炼狱", "ABSORVIDO",
            "Escala absoluta", "FALTA"]:
    print(f"  resto '{bad}':", bad in src)
