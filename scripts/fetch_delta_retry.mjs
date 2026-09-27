// Verificação estrita do delta + retry dos que falharam
import fs from 'fs';
const OUT = '/home/z/my-project/research/ninja_data_new';
const cal = JSON.parse(fs.readFileSync('/home/z/my-project/research/release_calendar_full_0928.json', 'utf8'));

// parse estrito: o list.json é JSONP getFormList({list:[{id:...}]})
const rawOld = fs.readFileSync('/home/z/my-project/research/fresh_ninja_list_0928.json', 'utf8');
const s = rawOld.slice(rawOld.indexOf('{'), rawOld.lastIndexOf('}') + 1);
const oldIds = new Set();
try {
  const o = JSON.parse(s);
  (o.list || o).forEach(n => { if (n.id) oldIds.add(String(n.id).replace(/\D/g, '').padStart(8, '0')); });
} catch (e) {
  // fallback: pares "id":"110xxxxx"
  for (const m of rawOld.matchAll(/"id"\s*:\s*"?(\d{8})/g)) oldIds.add(m[1]);
}
console.log('ids reais na API antiga:', oldIds.size);
const calIds = cal.map(e => String(e.id)).filter(id => /^\d{8}$/.test(id));
const missing = calIds.filter(id => !oldIds.has(id));
console.log('delta REAL:', missing.length);
const toFetch = missing.filter(id => {
  const f = `${OUT}/${id}.json`;
  return !(fs.existsSync(f) && fs.statSync(f).size > 500);
});
console.log('a baixar agora:', toFetch.length, toFetch.slice(0, 20).join(','));
const UA = { 'User-Agent': 'Mozilla/5.0 Chrome/126', Referer: 'https://hyrzol.qq.com/web201811/ninja-detail.html' };
let ok = 0; const fail = [];
for (const id of [...toFetch, '11100201', '11028201', '11023601']) {
  try {
    const res = await fetch(`https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/${id}.json`, { headers: UA, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const t = Buffer.from(await res.arrayBuffer()).toString('utf8');
    if (t.length < 400) throw new Error('pequeno');
    fs.writeFileSync(`${OUT}/${id}.json`, t); ok++;
    console.log('OK', id, t.length);
  } catch (e) { fail.push(id + ':' + e.message); console.log('FAIL', id, e.message); }
  await new Promise(r => setTimeout(r, 150));
}
console.log('concluído:', ok, 'falhas:', fail.length);
