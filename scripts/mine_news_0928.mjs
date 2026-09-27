// Minerador v2 — feed de notícias oficial + parse do calendário rico
import fs from 'fs';

const OUT = '/home/z/my-project/research';
const REF = 'https://hyrzol.qq.com/web201811/list-news.html';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36', Referer: REF };

async function get(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer()).toString('utf8');
}
const save = (n, t) => { fs.writeFileSync(`${OUT}/${n}`, t); console.log(`OK ${n} (${t.length}b)`); };

// ---- 1) Parse do calendário rico (JSONP) ----
const raw = fs.readFileSync(`${OUT}/fresh_release_calendar_0928.json`, 'utf8');
const json = raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
const cal = JSON.parse(json).list;
const fields = cal.length ? Object.keys(cal[0]) : [];
console.log('calendário:', cal.length, 'entradas | campos:', fields.join(','));
const tidy = cal.map(e => ({
  id: String(e.rzwyID), name: e.rzmc, release: e.rzsxsj, grade: e.rzpj,
  attr: e.rzsx, gender: e.rzxb, desc: e.rzxz, how: e.hqfs, tags: [e.jb1, e.jb2, e.jb3].filter(Boolean),
}));
save('release_calendar_full_0928.json', JSON.stringify(tidy, null, 1));
console.log('amostra novos:', JSON.stringify(tidy.filter(e => ['11020001', '11012801', '11160201'].includes(e.id)), null, 1).slice(0, 1500));

// ---- 2) Feed de notícias: testar variantes até status 0 ----
const variants = [
  (ch, pg) => `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&page=${pg}&pagesize=30&order=sIdxTime&type=iTag&id=${ch}`,
  (ch, pg) => `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&page=${pg}&pagesize=30&order=sIdxTime&type=iTag&id=${ch}&source=web201811`,
  (ch, pg) => `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&page=${pg}&pagesize=30&order=sIdxTime&r0=script&r1=NewsObjX${pg}&type=iTag&id=${ch}&source=`,
];
let feed = null;
for (let i = 0; i < variants.length && !feed; i++) {
  try {
    const t = await get(variants[i]('5684', 1));
    if (t.includes('"status":0') || t.includes('"status":"0"')) {
      console.log('variante', i, 'FUNCIONA');
      feed = variants[i];
      save('feed_variant.txt', variants[i]);
    } else console.log('variante', i, '→', t.slice(0, 120));
  } catch (e) { console.log('variante', i, 'ERR', e.message); }
}

if (feed) {
  const items = [];
  for (const ch of ['5684', '5685', '5686', '18704']) {
    for (const pg of ['1', '2', '3']) {
      try {
        let t = await get(feed(ch, pg));
        let body = t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1);
        const o = JSON.parse(body);
        const res = o?.msg?.result || [];
        for (const r of res) items.push({ id: r.iNewsId, ch, title: r.sTitle, time: r.sIdxTime, redirect: r.iIsRedirect });
      } catch (e) { console.log(`ch${ch} p${pg} err:`, e.message); }
    }
  }
  // dedupe
  const seen = new Set(); const uniq = [];
  for (const it of items) if (!seen.has(it.id)) { seen.add(it.id); uniq.push(it); }
  uniq.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  save('news_feed_0928.json', JSON.stringify(uniq, null, 1));
  console.log('total notícias:', uniq.length);
  console.log('últimas 25:');
  uniq.slice(0, 25).forEach(n => console.log(`  [${(n.time || '').slice(0, 10)}] ${n.id} ${n.title}`));
}
