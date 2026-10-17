// RECON DA API ADMIN — descobre TODOS os endpoints de dados do hyrzol.qq.com
// Estratégia 1: crawl das páginas oficiais + bundles JS → extrai paths reais referenciados
// Estratégia 2: dicionário de paths candidatos sob as estações conhecidas
// Saída: research/admin_api_recon.json + log no console
import fs from 'fs';

const UA = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36',
  Referer: 'https://hyrzol.qq.com/',
};
const found = {}; // url -> {status, size, kind, jsonp?, sample?}
const seen = new Set();

function note(url, status, body, size, kind) {
  found[url] = { status, size, kind, jsonp: /^\s*\w+\(/.test(body || ''), sample: (body || '').slice(0, 120) };
}

async function get(url, timeout = 12000) {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
    const buf = Buffer.from(await res.arrayBuffer());
    let text = buf.toString('utf8');
    // tenta decodificar GBK se tiver caracteres de reposição
    if (text.includes('\uFFFD')) {
      try { text = new TextDecoder('gbk').decode(buf); } catch { /* mantém utf8 */ }
    }
    return { status: res.status, text, size: buf.length };
  } catch (e) { return { status: 0, text: '', size: 0, err: e.message }; }
}

// ---------- 1) crawl de páginas e JS para achar paths reais ----------
const PAGES = [
  'https://hyrzol.qq.com/',
  'https://hyrzol.qq.com/web201811/ninja-detail.html',
  'https://hyrzol.qq.com/web201811/list-news.html',
  'https://hyrzol.qq.com/web201811/simulator.html',
  'https://hyrzol.qq.com/web201811/index.html',
];
const PATH_RE = /(?:https?:\/\/[a-zA-Z0-9.-]+)?(?:\/(?:act|zlkdatasys)\/[a-zA-Z0-9_/${}-]+?\.(?:json|js|txt))|(?:https?:\/\/game\.gtimg\.cn\/images\/hyrzol\/[a-zA-Z0-9_/.${}-]+)/g;
const jsBundles = new Set();

for (const page of PAGES) {
  const r = await get(page);
  if (r.status !== 200) continue;
  // links de JS
  for (const m of r.text.matchAll(/src="(\/[^"]+\.js[^"]*)"/g)) jsBundles.add(m[1]);
  for (const m of r.text.matchAll(PATH_RE)) {
    const url = m[0].startsWith('http') ? m[0] : `https://hyrzol.qq.com${m[0]}`;
    if (!seen.has(url)) { seen.add(url); const rr = await get(url); note(url, rr.status, rr.text, rr.size, rr.status === 200 ? 'descoberto-no-html' : 'referenciado-morto'); }
  }
}

// ---------- 2) bundles JS: procurar mais paths ----------
for (const b of [...jsBundles].slice(0, 40)) {
  const url = b.startsWith('http') ? b : `https://hyrzol.qq.com${b}`;
  const r = await get(url);
  if (r.status !== 200) continue;
  for (const m of r.text.matchAll(PATH_RE)) {
    const full = m[0].startsWith('http') ? m[0] : `https://hyrzol.qq.com${m[0]}`;
    if (!seen.has(full)) { seen.add(full); const rr = await get(full); note(full, rr.status, rr.text, rr.size, rr.status === 200 ? 'descoberto-no-js' : 'referenciado-morto'); }
  }
}

// ---------- 3) dicionário de candidatos sob as estações ----------
const STATIONS = [
  'https://hyrzol.qq.com/act/a20241212hyol_admin_json',
  'https://hyrzol.qq.com/zlkdatasys',
  'https://game.gtimg.cn/images/hyrzol/act/a20241212hyol_admin_json',
];
const CANDIDATES = [
  'ninja-data/ninja_list.json', 'ninja-data/tagList.json', 'ninja-data/version.json',
  'pet-data/pet_list.json', 'pet-data/list.json', 'pet_list.json', 'pets.json', 'tls_list.json',
  'news/news_list.json', 'news_list.json', 'notice_list.json', 'announce.json',
  'server/server_list.json', 'server_list.json', 'servers.json',
  'item/item_list.json', 'item_list.json', 'prop_list.json', 'store_list.json',
  'summon/summon_list.json', 'summon_list.json', 'kuchiyose.json',
  'talent/talent_list.json', 'talent_list.json', 'talents.json',
  'config.json', 'version.json', 'ver.json', 'update.json', 'banner_list.json',
  'activity_list.json', 'event_list.json', 'calendar.json', 'exchange_list.json',
  'ninja_form_list_jp/list.json', 'tls_list/list.json', 'ninja_detail_v2_jp/11020001.json',
];
for (const st of STATIONS) {
  for (const c of CANDIDATES) {
    const url = `${st}/${c}`;
    if (seen.has(url)) continue;
    seen.add(url);
    const r = await get(url, 8000);
    if (r.status === 200 && r.size > 50) note(url, r.status, r.text, r.size, 'probing-hit');
    else if (r.status === 200) note(url, r.status, r.text, r.size, 'probing-vazio');
  }
}

// ---------- 4) feed de notícias gicp: enumerar canais ----------
for (const ch of ['5684', '5685', '5686', '18704', '5687', '5688', '5683', '18703', '18705']) {
  const url = `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&p2=${ch}&page=1&pagesize=5`;
  if (seen.has(url)) continue;
  seen.add(url);
  const r = await get(url, 8000);
  if (r.status === 200 && r.size > 100) note(url, r.status, r.text, r.size, 'feed-noticias');
}

const hits = Object.fromEntries(Object.entries(found).filter(([, v]) => v.status === 200));
const report = {
  geradoEm: new Date().toISOString(),
  totalSondado: seen.size,
  totalAtivos: Object.keys(hits).length,
  endpoints: found,
};
const REPO_ROOT = new URL('../../', import.meta.url).pathname;
fs.writeFileSync(`${REPO_ROOT}research/admin_api_recon.json`, JSON.stringify(report, null, 1));
console.log(`sondados: ${seen.size} | ativos: ${Object.keys(hits).length}`);
for (const [u, v] of Object.entries(hits)) console.log(`  [${v.kind}] ${v.size}B ${u}`);
