#!/bin/bash
# Caça de kits + códigos + meta (buscas web via z-ai CLI)
cd /home/z/my-project/research
declare -A Q=(
  [q1_teuchi_kit]='火影忍者OL 手打 技能 介绍 追打'
  [q2_teuchi_meta]='火影忍者OL 手打 阵容 搭配 强度'
  [q3_hinata_rtn]='火影忍者OL 雏田 忍者之路 技能'
  [q4_hanabi]='火影忍者OL 日向花火 仙子 技能'
  [q5_sasuke_rtn]='火影忍者OL 佐助 忍者之路 技能'
  [q6_masked]='火影忍者OL 神秘面具男 忍者之路 技能'
  [q7_codes]='火影忍者忍者新世代 口令码 9月'
  [q8_codes2]='火影忍者OL 忍者新世代 兑换码 最新'
  [q9_expedition]='火影忍者OL 忍界远征 赛季 令状 攻略'
  [q10_f2p]='火影忍者OL 手游 平民 资源 规划 攻略'
  [q11_meta]='火影忍者OL 忍者新世代 版本 强势忍者 2026'
  [q12_shizune]='火影忍者OL 静音 仙子 转盘 佳人有约'
)
for k in "${!Q[@]}"; do
  echo "== $k: ${Q[$k]}"
  z-ai function -n web_search -a "{\"query\": \"${Q[$k]}\", \"num\": 8}" -o "${k}.json" 2>/dev/null || echo "  (falhou)"
  sleep 1
done
echo DONE
