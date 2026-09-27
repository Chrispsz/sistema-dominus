// Localiza os ingameIds dos ninjas citados nos metas da doutrina/comunidade
import { createJiti } from 'jiti'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jiti = createJiti(import.meta.url, { alias: { '@': path.resolve(__dirname, '../src') } })

const { NINJAS } = await jiti.import('@/lib/nol')

const wanted = [
  'Teuchi', 'Homem Mascarado', 'Hanabi', 'Hinata', 'Sasuke', 'Chiyo', 'Minato',
  'Madara', 'Itachi', 'Orochimaru', 'Mitsuki', 'Killer Bee', 'Deidara', 'Han ',
  'Zabuza', 'Haku', 'Hidan', 'Sasori', 'Pain', 'Tsunade', 'Sakura Haruno',
  'Kinkaku', '千手扉间', '波风水门', 'Rōshi', 'Shino',
]
for (const w of wanted) {
  const hits = NINJAS.filter(n => n.namePt.includes(w.trim()) || n.name.includes(w.trim()))
    .map(n => `${n.ingameId}:${n.namePt}[${n.grade}]`)
  if (hits.length) console.log(`${w}: ${hits.join(' · ')}`)
}
