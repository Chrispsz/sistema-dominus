// pesquisa CN da versão atual do jogo (火影忍者OL手游) — masmorras de cupom/gato/lobos
import ZAI from 'z-ai-web-dev-sdk'

const QUERIES = [
  { k: 'cupom_cn', q: '火影忍者OL手游 优惠券 副本 每周 攻略 阵容' },
  { k: 'fuku_cn', q: '火影忍者OL手游 福禄丸 无限 攻略 阵容 打法' },
  { k: 'wolf_cn', q: '火影忍者OL手游 狼 副本 阵容 攻略' },
  { k: 'abund_cn', q: '火影忍者OL手游 丰饶之间 经验修炼 赏金试炼 声望 试训' },
  { k: 'weekly_cn', q: '火影忍者OL手游 每周活动 周常 奖励 攻略 2025' },
  { k: 'han_cn', q: '火影忍者OL手游 汉 五尾 丰饶 追打 阵容' },
]

const zai = await ZAI.create()
for (const { k, q } of QUERIES) {
  try {
    const res = await zai.functions.invoke('web_search', { query: q, num: 8 })
    console.log(`\n=== ${k} :: ${q} ===`)
    for (const r of res) console.log(`- ${(r.date || '').slice(0, 10)} | ${r.host_name} | ${r.name?.slice(0, 80)}\n    ${r.snippet?.slice(0, 240)}`)
  } catch (e) { console.log(`=== ${k} ERRO: ${e.message}`) }
  await new Promise(r => setTimeout(r, 1200))
}
