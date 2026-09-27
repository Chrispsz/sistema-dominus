// busca conhecimento dos modos do jogo via web_search (Z.ai)
import ZAI from 'z-ai-web-dev-sdk'

const QUERIES = [
  { k: 'trialroom', q: 'Naruto Online Mobile "Trial Room" experience trial bounty trial guide teams' },
  { k: 'lobo', q: 'Naruto Online Mobile calabouco do lobo wolf dungeon farm cupons equipe' },
  { k: 'tonton', q: 'Naruto Online Mobile cofre da Tonton cupons loja do gato' },
  { k: 'fukuru', q: 'Naruto Online Mobile Fukurukumaru infinito combo cupons guia' },
  { k: 'dungeons', q: 'Naruto Online Mobile weekly dungeons teams Kidomaru Deidara Han coupon' },
  { k: 'gengetsu', q: 'Naruto Online Mobile Gengetsu farm dungeon Panda Choji Darui Moo' },
  { k: 'weekly', q: 'Naruto Online Mobile eventos semanais recompensa reset weekly challenge score' },
]

const zai = await ZAI.create()
for (const { k, q } of QUERIES) {
  try {
    const res = await zai.functions.invoke('web_search', { query: q, num: 8 })
    console.log(`\n=== ${k} :: ${q} ===`)
    for (const r of res) console.log(`- ${(r.date || '').slice(0, 10)} | ${r.host_name} | ${r.name?.slice(0, 90)}\n    ${r.snippet?.slice(0, 220)}`)
  } catch (e) { console.log(`=== ${k} ERRO: ${e.message}`) }
  await new Promise(r => setTimeout(r, 1200))
}
