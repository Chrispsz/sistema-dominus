// Puxa DESCRIÇÕES + duração + views de vídeos específicos via innertube /next (rota que funciona)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const HDRS = {
  'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+cb; SOCS=CAISNQgQEitib3FfaWRlbnRpdHlmcm9udGVuZHVpc2VydmVyXzIwMjMwODI5LjA3X3AxGgJlbiACGgYIgLC_pwY',
}

async function next(id) {
  const body = { context: { client: { clientName: 'WEB', clientVersion: '2.20240901.00.00', hl: 'pt', gl: 'BR' } }, videoId: id }
  const r = await fetch(`https://www.youtube.com/youtubei/v1/next?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8`, {
    method: 'POST', headers: { ...HDRS, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  })
  if (!r.ok) return null
  return r.json()
}

function walk(node, key, out) {
  if (!node || typeof node !== 'object') return
  const emit = v => (typeof out === 'function' ? out(v) : out.push(v))
  if (Array.isArray(node)) { node.forEach(n => walk(n, key, out)); return }
  for (const k of Object.keys(node)) { if (k === key) emit(node[k]); else walk(node[k], key, out) }
}

function extract(d) {
  const res = { title: '', desc: '', date: '', views: '', length: '', owner: '' }
  walk(d, 'videoPrimaryInfoRenderer', v => {
    res.title = v.title?.runs?.[0]?.text || res.title
    res.date = v.dateText?.simpleText || v.relativeDateText?.simpleText || ''
    res.views = v.viewCount?.videoViewCountRenderer?.viewCount?.simpleText || ''
  })
  walk(d, 'videoSecondaryInfoRenderer', v => {
    res.owner = v.owner?.videoOwnerRenderer?.title?.runs?.[0]?.text || ''
    const at = v.attributedDescription
    res.desc = at?.content || v.description?.runs?.map(r => r.text).join('') || ''
  })
  walk(d, 'playerOverlayRenderer', _ => {})
  walk(d, 'lengthText', t => { if (!res.length && t.simpleText) res.length = t.simpleText })
  walk(d, 'videoDescriptionHeaderRenderer', h => {
    if (h.date?.simpleText) res.date = res.date || h.date.simpleText
    if (h.viewCount?.simpleText) res.views = res.views || h.viewCount.simpleText
  })
  return res
}

const ids = process.argv.slice(2)
const out = {}
for (const id of ids) {
  try {
    const d = await next(id)
    out[id] = d ? extract(d) : { err: 'no data' }
    out[id].id = id
  } catch (e) { out[id] = { id, err: String(e).slice(0, 120) } }
}
console.log(JSON.stringify(out, null, 1))
