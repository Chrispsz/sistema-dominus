#!/usr/bin/env bash
# v7.37 REDESIGN — passada mecânica de classes (específico -> genérico)
# Converte a linguagem stone/cyberpunk para o sistema Linear/Cal.com:
# panels neutros, tiles internos, hierarquia de tipografia, bordas hairline.
set -euo pipefail
cd /home/z/my-project

FILES="src/components/nol/dominus.tsx src/components/nol/simulator.tsx src/components/nol/roster.tsx src/components/nol/database.tsx src/components/nol/guide.tsx src/components/nol/intel.tsx src/components/nol/doutrina.tsx"

for f in $FILES; do
  sed -i \
    -e 's/bg-gradient-to-b from-emerald-950\/60 to-stone-900\/70 border-emerald-500\/40/panel/g' \
    -e 's/bg-gradient-to-b from-purple-950\/60 to-stone-900\/70 border-purple-500\/40/panel/g' \
    -e 's/bg-stone-900\/70 border-emerald-500\/20/panel/g' \
    -e 's/bg-stone-900\/70 border-cyan-500\/30/panel/g' \
    -e 's/bg-stone-900\/70 border-cyan-500\/20/panel/g' \
    -e 's/bg-stone-900\/70 border-amber-500\/25/panel/g' \
    -e 's/bg-stone-900\/70 border-amber-500\/20/panel/g' \
    -e 's/bg-stone-900\/70 border-purple-500\/40/panel/g' \
    -e 's/bg-stone-900\/70 border-purple-500\/20/panel/g' \
    -e 's/bg-stone-900\/70 border-red-500\/25/panel/g' \
    -e 's/bg-stone-900\/70 border-stone-700\/60/panel/g' \
    -e 's/bg-stone-900\/70 border-stone-700/panel/g' \
    -e 's/bg-stone-900\/60 border-stone-700\/60/panel/g' \
    -e 's/rounded-xl border border-amber-500\/25 bg-stone-900\/70/panel/g' \
    -e 's/rounded-xl border border-cyan-500\/25 bg-stone-900\/60/panel/g' \
    -e 's/rounded-lg border border-stone-700 bg-stone-800\/40/tile/g' \
    -e 's/rounded-lg border border-stone-700 bg-stone-800\/50/tile/g' \
    -e 's/rounded-lg border border-stone-700 bg-stone-800\/60/tile/g' \
    -e 's/rounded-lg border border-stone-700 bg-stone-900\/60/tile/g' \
    -e 's/rounded-lg border border-stone-800 bg-stone-900\/50/tile/g' \
    -e 's/rounded border border-stone-800 bg-stone-900\/50/tile/g' \
    -e 's/rounded border border-stone-800 bg-stone-900\/60/tile/g' \
    -e 's/rounded-lg bg-stone-900\/60 border border-stone-700\/70/tile/g' \
    -e 's/rounded-lg bg-stone-900\/60 border border-stone-700/tile/g' \
    -e 's/rounded-lg bg-stone-900\/60 border border-amber-500\/25/tile border-amber-400\/20/g' \
    -e 's/rounded-lg bg-stone-900\/60 border border-stone-700 p-2 mb-2/tile p-2 mb-2/g' \
    -e 's/bg-stone-800 border-stone-700/bg-white\/[0.04] border-white\/10/g' \
    -e 's/bg-stone-800 border-stone-600/bg-white\/[0.04] border-white\/10/g' \
    -e 's/bg-stone-900 border-stone-700/bg-popover border-white\/10/g' \
    -e 's/border-stone-700 bg-stone-800\/60/border-white\/10 bg-white\/\[0.03\]/g' \
    -e 's/bg-stone-800\/40/bg-white\/[0.025]/g' \
    -e 's/bg-stone-900\/50/bg-white\/\[0.02\]/g' \
    -e 's/bg-stone-900\/60/bg-white\/\[0.02\]/g' \
    -e 's/bg-stone-800\/50/bg-white\/\[0.03\]/g' \
    -e 's/bg-stone-900\/80/bg-black\/30/g' \
    -e 's/bg-stone-950\/40/bg-black\/30/g' \
    -e 's/border-stone-700\/60/border-white\/[0.06]/g' \
    -e 's/border-stone-700/border-white\/10/g' \
    -e 's/border-stone-800/border-white\/\[0.06\]/g' \
    -e 's/border-stone-600/border-white\/[0.12]/g' \
    -e 's/text-slate-100/text-zinc-100/g' \
    -e 's/text-slate-200/text-zinc-200/g' \
    -e 's/text-slate-300/text-zinc-300/g' \
    -e 's/text-slate-400/text-zinc-400/g' \
    -e 's/text-slate-500/text-zinc-500/g' \
    -e 's/text-slate-600/text-zinc-600/g' \
    -e 's/text-stone-500/text-zinc-500/g' \
    -e 's/text-stone-700/text-zinc-700/g' \
    -e 's/bg-stone-700/bg-zinc-700/g' \
    -e 's/bg-stone-800/bg-white\/[0.05]/g' \
    -e 's/bg-stone-900\/70/panel/g' \
    \
    -e 's/font-black text-cyan-300 tracking-widest text-base/h-card text-sm/g' \
    -e 's/font-black text-cyan-300 tracking-widest text-sm/h-card/g' \
    -e 's/font-black text-emerald-300 tracking-widest text-base/h-card text-sm/g' \
    -e 's/font-black text-emerald-300 tracking-widest text-sm/h-card/g' \
    -e 's/font-black text-amber-300 tracking-widest text-base/h-card text-sm/g' \
    -e 's/font-black text-amber-300 tracking-widest text-sm/h-card/g' \
    -e 's/font-black text-purple-300 tracking-widest text-base/h-card text-sm/g' \
    -e 's/font-black text-purple-300 tracking-widest text-sm/h-card/g' \
    -e 's/font-black text-red-300 tracking-widest text-sm/h-card/g' \
    -e 's/font-black text-slate-100 text-sm/h-card/g' \
    -e 's/font-bold text-slate-200 text-sm/h-card/g' \
    -e 's/font-black text-amber-300 tracking-widest/text-[13px] font-medium tracking-[-0.01em] text-zinc-200/g' \
    -e 's/font-black text-cyan-300 tracking-widest/text-[13px] font-medium tracking-[-0.01em] text-zinc-200/g' \
    -e 's/text-\[10px\] uppercase tracking-wider text-zinc-500 font-bold/h-overline/g' \
    -e 's/text-\[10px\] uppercase tracking-wide text-zinc-500/h-overline/g' \
    -e 's/font-black/font-semibold/g' \
    -e 's/tracking-widest/tracking-[-0.01em]/g' \
    \
    -e 's/bg-emerald-500 hover:bg-emerald-600 text-black font-bold/bg-emerald-500 hover:bg-emerald-500\/90 text-\[#09090b\] font-medium/g' \
    -e 's/bg-emerald-500 hover:bg-emerald-600 text-white/bg-emerald-500 hover:bg-emerald-500\/90 text-\[#09090b\] font-medium/g' \
    -e 's/border-emerald-400 bg-emerald-500\/10 text-emerald-300 font-bold shadow shadow-emerald-500\/10/border-emerald-400\/40 bg-emerald-500\/\[0.08\] text-emerald-300 font-medium/g' \
    -e 's/border-emerald-400 text-emerald-300 bg-emerald-500\/10/border-emerald-400\/40 bg-emerald-500\/\[0.08\] text-emerald-300 font-medium/g' \
    -e 's/border-emerald-400\/70 bg-emerald-500\/10/border-emerald-400\/50 bg-emerald-500\/[0.08]/g' \
    "$f"
  echo "ok $f"
done

# varredura de resíduos
echo "--- residuos stone/slate:"
rg -c "stone-|slate-" $FILES || echo "limpo"
