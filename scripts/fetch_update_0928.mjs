// SISTEMA DOMINUS — refresh 28/09/2026: APIs oficiais + notícias
import fs from 'fs';

const OUT = '/home/z/my-project/research';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36' };

async function get(url, encoding = 'utf8') {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.toString('utf8');
}

async function tryGet(label, url) {
  try {
    const txt = await get(url);
    fs.writeFileSync(`${OUT}/${label}`, txt);
    console.log(`OK  ${label}  (${txt.length} bytes)`);
    return txt;
  } catch (e) {
    console.log(`FAIL ${label}: ${e.message}`);
    return null;
  }
}

// 1) Lista oficial de ninjas (verifica se novos entraram)
const list = await tryGet('fresh_ninja_list_0928.json', 'https://hyrzol.qq.com/zlkdatasys/ninja_form_list_jp/list.json');

// 2) Detalhes dos ninjas novos (IDs do release_calendar)
const ids = {
  teuchi: '11020001',
  hinata_rtn: '11012801',
  hanabi_fairy: '11160201',
  maskedman_rtn: '11081101',
  sasuke_rtn: '11002111',
};
for (const [k, id] of Object.entries(ids)) {
  await tryGet(`detail_${k}_${id}.json`, `https://hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/${id}.json`);
}

// 3) Feed oficial de notícias (canais 5684=notícias, 5685/5686, 18704) — 3 páginas cada
const chs = ['5684', '5685', '5686', '18704'];
for (const ch of chs) {
  for (const page of ['1', '2']) {
    const url = `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&page=${page}&pagesize=30&order=sIdxTime&r0=script&r1=NewsObj${ch}${page}&type=iTag&id=${ch}&source=undefined`;
    await tryGet(`feed_ch${ch}_p${page}_0928.json`, url);
  }
}

// 4) Estação de lançamentos (release calendar) — refresh
for (const u of [
  'https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/ninja_list.json',
  'https://game.gtimg.cn/images/hyrzol/act/a20241212hyol_admin_json/ninja-data/ninja_list.json',
]) {
  const ok = await tryGet('fresh_release_calendar_0928.json', u);
  if (ok) break;
}

// 5) Pets (invocações normais) — refresh
await tryGet('fresh_tls_0928.json', 'https://hyrzol.qq.com/zlkdatasys/tls_list/list.json');

console.log('DONE');
