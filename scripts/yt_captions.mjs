// Tenta captionsTracks via /player com clients alternativos (ANDROID/IOS/WEB_EMBEDDED)
const KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8'
const CLIENTS = [
  { name: 'ANDROID', context: { client: { clientName: 'ANDROID', clientVersion: '19.09.37', androidSdkVersion: 30, hl: 'pt', gl: 'BR' } } },
  { name: 'IOS', context: { client: { clientName: 'IOS', clientVersion: '19.09.3', deviceModel: 'iPhone14,3', hl: 'pt', gl: 'BR' } } },
  { name: 'WEB', context: { client: { clientName: 'WEB', clientVersion: '2.20240901.00.00', hl: 'pt', gl: 'BR' } } },
]

async function player(id, client) {
  const r = await fetch(`https://www.youtube.com/youtubei/v1/player?key=${KEY}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip' },
    body: JSON.stringify({ ...client, videoId: id, contentCheckOk: true, racyCheckOk: true })
  })
  if (!r.ok) return { err: r.status }
  return r.json()
}

const id = process.argv[2]
for (const c of CLIENTS) {
  try {
    const d = await player(id, c)
    const status = d?.playabilityStatus?.status
    const tracks = d?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []
    console.log(`--- ${c.name}: status=${status} tracks=${tracks.length}`)
    for (const t of tracks.slice(0, 4)) console.log(`   ${t.languageCode} kind=${t.kind} name=${t.name?.simpleText || t.name?.runs?.[0]?.text} url=${(t.baseUrl || '').slice(0, 90)}`)
    if (tracks.length) {
      const u = tracks[0].baseUrl + '&fmt=json3'
      const rr = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } })
      console.log('   FETCH TRANSCRIPT:', rr.status)
      if (rr.ok) {
        const j = await rr.json()
        const txt = (j.events || []).filter(e => e.segs).map(e => e.segs.map(s => s.utf8).join('')).join(' ')
        console.log('   TEXT[0:500]:', txt.slice(0, 500))
      }
    }
  } catch (e) { console.log(`--- ${c.name}: ERR ${String(e).slice(0, 100)}`) }
}
