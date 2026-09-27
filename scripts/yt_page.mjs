// pagina o feed completo de um canal via innertube browse (continuation)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const HDRS = {
  'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+cb; SOCS=CAISNQgQEitib3FfaWRlbnRpdHlmcm9udGVuZHVpc2VydmVyXzIwMjMwODI5LjA3X3AxGgJlbiACGgYIgLC_pwY',
}

function extractJson(html, marker) {
  const i = html.indexOf(marker)
  if (i < 0) return null
  let start = html.indexOf('{', i), depth = 0, inStr = false, esc = false
  for (let j = start; j < html.length; j++) {
    const c = html[j]
    if (esc) { esc = false; continue }
    if (c === '\\') { esc = true; continue }
    if (c === '"') inStr = !inStr
    if (inStr) continue
    if (c === '{') depth++
    else if (c === '}') { depth--; if (depth === 0) return JSON.parse(html.slice(start, j + 1)) }
  }
  return null
}
function walk(node, key, out) {
  if (!node || typeof node !== 'object') return
  const emit = v => { if (typeof out === 'function') out(v); else out.push(v) }
  if (Array.isArray(node)) { node.forEach(n => walk(n, key, out)); return }
  for (const k of Object.keys(node)) { if (k === key) emit(node[k]); else walk(node[k], key, out) }
}

function parseVideos(data) {
  const videos = []
  walk(data, 'videoRenderer', out => {
    if (!out.videoId) return
    videos.push({ id: out.videoId, title: out.title?.runs?.[0]?.text || '', published: out.publishedTimeText?.simpleText || '' })
  })
  walk(data, 'lockupViewModel', lv => {
    const id = lv.contentId
    if (!id || videos.some(v => v.id === id)) return
    const meta = lv.metadata?.lockupMetadataViewModel || {}
    let published = ''
    walk(meta, 'text', tx => { if (tx.content && /atrás|ago|hora|dia|semana|mês|meses|ano/i.test(tx.content)) published = tx.content })
    videos.push({ id, title: meta.title?.content || '', published })
  })
  return videos
}

const handle = process.argv[2]
const kw = (process.argv[3] || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
const r = await fetch(`https://www.youtube.com/@${handle}/videos`, { headers: HDRS })
const html = await r.text()
const data = extractJson(html, 'ytInitialData =')
let all = parseVideos(data)
console.log(`# @${handle} página 1: ${all.length} vídeos`)
// continuations
let tokens = []
walk(data, 'continuationCommand', c => { if (c.token) tokens.push(c.token) })
let page = 2
while (tokens.length && page <= 12) {
  const token = tokens[0]
  const rr = await fetch('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
    method: 'POST',
    headers: { 'User-Agent': UA, 'Content-Type': 'application/json', 'X-Youtube-Client-Name': '1', 'X-Youtube-Client-Version': '2.20240901.00.00', Origin: 'https://www.youtube.com', Referer: `https://www.youtube.com/@${handle}/videos` },
    body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: '2.20240901.00.00', hl: 'pt-BR' } }, continuation: token }),
  })
  if (!rr.ok) { console.log('browse', rr.status, '— parando'); break }
  const j = await rr.json()
  const vids = parseVideos(j)
  if (!vids.length) { console.log('página', page, 'sem vídeos — parando'); break }
  all = all.concat(vids)
  console.log(`página ${page}: +${vids.length} (total ${all.length})`)
  tokens = []
  walk(j, 'continuationCommand', c => { if (c.token) tokens.push(c.token) })
  page++
  await new Promise(r => setTimeout(r, 900))
}
// salva tudo
await Bun.write(`/home/z/my-project/scripts/yt_data/all_videos_${handle}.txt`, all.map(v => `[${v.id}] ${v.published} :: ${v.title}`).join('\n'))
console.log(`SALVO all_videos_${handle}.txt (${all.length})`)
if (kw.length) {
  const hits = all.filter(v => kw.some(k => v.title.toLowerCase().includes(k)))
  console.log(`\n## ${hits.length} vídeos casando com [${kw.join(', ')}]:`)
  hits.forEach(v => console.log(`[${v.id}] ${v.published} :: ${v.title}`))
}
