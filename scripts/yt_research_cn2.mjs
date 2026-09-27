// aprofunda: 炼狱猫/炼狱狼/激战九尾/优惠券 — versão atual
import ZAI from 'z-ai-web-dev-sdk'

const QUERIES = [
  { k: 'inferno_cat', q: '火影忍者OL手游 炼狱福禄丸 阵容 攻略' },
  { k: 'inferno_wolf', q: '火影忍者OL手游 炼狱狼 阵容 打狼 攻略' },
  { k: 'kyuubi', q: '火影忍者OL手游 激战九尾 阵容 追打 500%' },
  { k: 'fukuru_inf', q: '火影忍者OL手游 福禄丸 无限试炼 优惠券' },
  { k: 'coupon_src', q: '火影忍者OL手游 优惠券 获得 途径 封印卷轴' },
  { k: 'new_abund', q: '忍者新世代 新丰饶 毕业阵容 火神' },
]

const zai = await ZAI.create()
for (const { k, q } of QUERIES) {
  try {
    const res = await zai.functions.invoke('web_search', { query: q, num: 8 })
    console.log(`\n=== ${k} :: ${q} ===`)
    for (const r of res) console.log(`- ${(r.date || '').slice(0, 10)} | ${r.host_name} | ${r.name?.slice(0, 85)}\n    ${r.snippet?.slice(0, 250)}\n    ${r.url?.slice(0, 110)}`)
  } catch (e) { console.log(`=== ${k} ERRO: ${e.message}`) }
  await new Promise(r => setTimeout(r, 1200))
}
