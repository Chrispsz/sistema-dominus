// yt_study.mjs — estuda canais YouTube do jogo (lista vídeos + baixa transcrições)
// uso:
//   bun scripts/yt_study.mjs list  <handle>              → lista vídeos do canal
//   bun scripts/yt_study.mjs grab  <videoId> [outFile]   → baixa transcrição de 1 vídeo
//   bun scripts/yt_study.mjs study <handle> <outdir> <max> [keywordsCSV] → lista+transcreve
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const HDRS = {
  'User-Agent': UA,
  'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
  Cookie: 'CONSENT=YES+cb; SOCS=CAISNQgQEitib3FfaWRlbnRpdHlmcm9udGVuZHVpc2VydmVyXzIwMjMwODI5LjA3X3AxGgJlbiACGgYIgLC_pwY',
}

function extractJson(html, marker) {
  const i = html.indexOf(marker)
  if (i < 0) return null
  let start = html.indexOf('{', i)
  let depth = 0, inStr = false, esc = false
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
  const emit = (v) => { if (typeof out === 'function') out(v); else out.push(v) }
  if (Array.isArray(node)) { node.forEach(n => walk(n, key, out)); return }
  for (const k of Object.keys(node)) {
    if (k === key) emit(node[k])
    else walk(node[k], key, out)
  }
}

async function channelVideos(handle) {
  const url = `https://www.youtube.com/@${handle}/videos`
  const r = await fetch(url, { headers: HDRS })
  const html = await r.text()
  const data = extractJson(html, 'ytInitialData =')
  if (!data) throw new Error(`sem ytInitialData em @${handle} (status ${r.status})`)
  const meta = data?.metadata?.channelMetadataRenderer || {}
  const videos = []
  walk(data, 'videoRenderer', out => {
    if (!out.videoId) return
    const t = out.title?.runs?.[0]?.text || ''
    videos.push({
      id: out.videoId, title: t,
      published: out.publishedTimeText?.simpleText || '',
      views: out.viewCountText?.simpleText || '',
      length: out.lengthText?.simpleText || '',
    })
  })
  // layout NOVO (2024+): lockupViewModel
  walk(data, 'lockupViewModel', lv => {
    const id = lv.contentId
    if (!id || videos.some(v => v.id === id)) return
    const meta = lv.metadata?.lockupMetadataViewModel || {}
    const title = meta.title?.content || ''
    let published = '', views = ''
    const parts = []
    walk(meta, 'metadataParts', mp => mp.forEach(p => p?.text?.content && parts.push(p.text.content)))
    walk(meta, 'text', tx => { if (tx.content) parts.push(tx.content) })
    for (const p of parts) {
      if (/atrás|ago|horas|dias|semanas|meses|anos|streams/i.test(p)) published = p
      else if (/visualiza|view|assistido/i.test(p)) views = p
    }
    videos.push({ id, title, published, views, length: '' })
  })
  return { channelId: meta.externalId || '?', channelTitle: meta.title || handle, videos }
}

async function transcript(videoId) {
  const r = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=pt-BR`, { headers: HDRS })
  const html = await r.text()
  const pr = extractJson(html, 'ytInitialPlayerResponse =')
  const tracks = pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []
  if (!tracks.length) return { title: pr?.videoDetails?.title || '', text: null, reason: 'sem legendas' }
  const pt = tracks.find(t => (t.languageCode || '').startsWith('pt'))
  const track = pt || tracks.find(t => (t.languageCode || '').startsWith('en')) || tracks[0]
  const u = track.baseUrl.replace(/\\u0026/g, '&') + '&fmt=json3'
  const rr = await fetch(u, { headers: HDRS })
  const j = await rr.json()
  const text = (j.events || [])
    .filter(e => e.segs)
    .map(e => e.segs.map(s => s.utf8).join('').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' ')
  return { title: pr?.videoDetails?.title || '', lang: track.languageCode, kind: track.kind || 'manual', text }
}

const [cmd, a, b, c, d] = process.argv.slice(2)
if (cmd === 'list') {
  const { channelId, channelTitle, videos } = await channelVideos(a)
  console.log(`# ${channelTitle} (${channelId}) — ${videos.length} vídeos no feed inicial`)
  videos.forEach((v, i) => console.log(`${String(i + 1).padStart(3)} [${v.id}] ${v.length} ${v.published} ${v.views} :: ${v.title}`))
} else if (cmd === 'grab') {
  const t = await transcript(a)
  const out = `### ${t.title}\n[lang=${t.lang} kind=${t.kind}]\n\n${t.text || `SEM LEGENDA (${t.reason})`}\n`
  if (b) { await Bun.write(b, out); console.log(`salvo → ${b} (${t.text ? t.text.length + ' chars' : t.reason})`) }
  else console.log(out.slice(0, 4000))
} else if (cmd === 'study') {
  const handle = a, outdir = b, max = parseInt(c || '12')
  const kw = (d || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
  const { channelTitle, videos } = await channelVideos(handle)
  console.log(`# ${channelTitle} — ${videos.length} vídeos`)
  let picked
  if (kw.length) {
    picked = videos.filter(v => kw.some(k => v.title.toLowerCase().includes(k)))
  } else picked = videos
  picked = picked.slice(0, max)
  console.log(`baixando ${picked.length} transcrições…`)
  await Bun.write(`${outdir}/${handle.replace(/[^a-z0-9]/gi, '_')}_index.txt`, picked.map(v => `[${v.id}] ${v.published} ${v.title}`).join('\n'))
  for (const v of picked) {
    try {
      const t = await transcript(v.id)
      const safe = v.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 60)
      await Bun.write(`${outdir}/${v.id}_${safe}.txt`, `### ${v.title}\n[${v.published} | ${v.length} | ${v.id}]\nlang=${t.lang} kind=${t.kind}\n\n${t.text || `SEM LEGENDA (${t.reason})`}\n`)
      console.log(`ok ${v.id} ${t.text ? t.text.length + 'c' : t.reason} :: ${v.title.slice(0, 70)}`)
    } catch (e) { console.log(`ERRO ${v.id}: ${e.message}`) }
    await new Promise(r => setTimeout(r, 800))
  }
} else {
  console.log('comandos: list | grab | study')
}
