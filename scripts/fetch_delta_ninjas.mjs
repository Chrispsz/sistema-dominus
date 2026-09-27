// Baixa os JSONPs individuais de TODOS os ninjas do calendário que faltam na lista antiga (255)
import fs from 'fs';
const OUT = '/home/z/my-project/research/ninja_data_new';
fs.mkdirSync(OUT, { recursive: true });

const cal = JSON.parse(fs.readFileSync('/home/z/my-project/research/release_calendar_full_0928.json', 'utf8'));
const rawOld = fs.readFileSync('/home/z/my-project/research/fresh_ninja_list_0928.json', 'utf8');
const haveOld = new Set(rawOld.match(/\d{8}/g) || []);
const ids = cal.map(e => String(e.id)).filter(id => /^\d{8}$/.test(id) && !haveOld.has(id));
console.log('ninjas no calendário:', cal.length, '| na API antiga:', haveOld.size, '| delta a baixar:', ids.length);

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126 Safari/537.36', Referer: 'https://hyrzol.qq.com/web201811/ninja-detail.html' };
let ok = 0, fail = [];
const results = [];
for (const id of ids) {
  const f = `${OUT}/${id}.json`;
  if (fs.existsSync(f) && fs.statSync(f).size > 500) { ok++; continue; }
  try {
    const res = await fetch(`https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/${id}.json`, { headers: UA, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const t = Buffer.from(await res.arrayBuffer()).toString('utf8');
    if (t.length < 400) throw new Error('pequeno: ' + t.slice(0, 60));
    fs.writeFileSync(f, t); ok++;
    results.push({ id, ok: true, size: t.length });
  } catch (e) { fail.push({ id, err: e.message }); results.push({ id, ok: false }); }
  await new Promise(r => setTimeout(r, 120));
}
console.log('baixados OK:', ok, '| falhas:', fail.length);
console.log('falhas:', JSON.stringify(fail.slice(0, 30)));
fs.writeFileSync('/home/z/my-project/research/delta_fetch_report.json', JSON.stringify({ ok, fail }, null, 1));
