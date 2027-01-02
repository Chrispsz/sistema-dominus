// ============================================================
// DOMINUS AGENTS — parte 2: POLIMENTO E QUALIDADE
//  - qa-tests          : valida schemas, integridade do grafo de chases, consistência
//  - translate-audit   : cobertura CN→PT + autopreenchimento conservador de nomes
//  - completeness-scan : régua de VARIANTE (simulador oficial + estação admin vs banco)
//                        + checklist informativo da OBRA vs banco do jogo
// ============================================================
import fs from 'fs';
import { readJson, writeJson, brtNow, brief, PIPE, DATA, RESEARCH, exists } from './lib.mjs';

// ==================================================================
// AGENTE 4 — qa-tests
// ==================================================================
export async function qaTests(state) {
  const checks = [];
  const t0 = Date.now();
  const add = (name, pass, details = '') => checks.push({ name, pass, details: brief(details, 160) });

  // ---- ninjas.json ----
  const ninjas = readJson(`${DATA}/ninjas.json`);
  const states = readJson(`${DATA}/states.json`);
  const releases = readJson(`${DATA}/releases.json`);
  const pets = readJson(`${DATA}/pets.json`);
  const leaders = readJson(`${DATA}/leaders.json`);

  const ids = ninjas.map((n) => String(n.ingameId));
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  add('IDs únicos (ingameId)', dupes.length === 0, dupes.length ? `duplicados: ${dupes.slice(0, 5).join(', ')}` : `${ids.length} ninjas`);
  add('Nome PT-BR', ninjas.every((n) => (n.namePt || '').length > 0), `${ninjas.filter((n) => !n.namePt).length} sem tradução`);
  add('Grau válido', ninjas.every((n) => ['SS', 'S', 'A', 'B'].includes(n.grade)), '');
  add('Elemento válido', ninjas.every((n) => ['Água', 'Fogo', 'Vento', 'Raio', 'Terra'].includes(n.element)), '');

  // grafo de chases: gatilhos e efeitos devem existir em states.json
  let chaseBad = 0, chaseTotal = 0, badIds = [];
  for (const n of ninjas) {
    for (const c of n.chases || []) {
      chaseTotal++;
      const knownPseudo = /^combo\d+$/;
      for (const tg of c.triggers || []) if (!states[tg] && !knownPseudo.test(tg)) { chaseBad++; badIds.push(`${n.ingameId}:${tg}`); }
      for (const ef of c.effects || []) if (!states[ef] && !knownPseudo.test(ef)) { chaseBad++; badIds.push(`${n.ingameId}:${ef}`); }
    }
  }
  add('Grafo de chases íntegro', chaseBad === 0, `${chaseTotal} chases · ${chaseBad} referência(s) inválida(s) ${badIds.slice(0, 3).join(' ')}`);

  let petBad = 0;
  for (const p of pets) for (const v of p.variants || []) {
    for (const tg of v.triggers || []) if (!states[tg]) petBad++;
    for (const ef of v.effects || []) if (!states[ef]) petBad++;
  }
  add('Invocações íntegras', petBad === 0, `${pets.length} invocações · ${petBad} ref. inválida(s)`);

  // ---- releases.json ----
  const relIds = new Set(releases.map((r) => String(r.id)));
  const ninjaIds = new Set(ids);
  const orphanReleases = [...relIds].filter((id) => !ninjaIds.has(id));
  const datesOk = releases.every((r) => !r.release || /^\d{4}-\d{2}-\d{2}/.test(r.release));
  add('Datas ISO no calendário', datesOk, `${releases.length} lançamentos`);
  add('Consistência releases↔banco', orphanReleases.length <= 6, `${orphanReleases.length} no calendário sem kit completo ainda ${orphanReleases.slice(0, 4).join(', ')}`);

  // ---- intel.json e demais ----
  let intelOk = true, intelKeys = 0;
  try { const intel = readJson(`${DATA}/intel.json`); intelKeys = Object.keys(intel).length; intelOk = intelKeys >= 12; } catch { intelOk = false; }
  add('intel.json parseável e completo', intelOk, `${intelKeys} seções`);
  add('leaders.json (5 mains)', leaders.length === 5, `${leaders.length} líderes`);
  add('states.json (estados)', Object.keys(states).length >= 12, `${Object.keys(states).length} estados`);

  const issues = checks.filter((c) => !c.pass);
  state.qa = {
    ranAt: brtNow(), total: checks.length, issues: issues.length,
    checks, topIssues: issues.map((i) => `${i.name}: ${i.details}`),
  };
  return {
    ok: true,
    changes: issues.length === 0 ? ['todos os checks passaram'] : issues.map((i) => `⚠ ${i.name}: ${i.details}`),
    summary: `${checks.length} checks · ${issues.length} problema(s)`,
    ms: Date.now() - t0,
  };
}

// ==================================================================
// AGENTE 5 — translate-audit
// ==================================================================
const CN_CLANS = {
  '宇智波': 'Uchiha', '日向': 'Hyūga', '春野': 'Haruno', '奈良': 'Nara', '秋道': 'Akimichi',
  '山中': 'Yamanaka', '油女': 'Aburame', '犬冢': 'Inuzuka', '千手': 'Senju', '漩涡': 'Uzumaki',
  '桃地': 'Momochi', '干柿': 'Hōzuki', '鬼灯': 'Hōzuki', '辉夜': 'Kaguya', '君麻吕': 'Kimimaro',
  '药师': 'Yakushi', '大蛇丸': 'Orochimaru', '自来也': 'Jiraiya', '纲手': 'Tsunade',
  '鸣人': 'Naruto', '佐助': 'Sasuke', '小樱': 'Sakura', '卡卡西': 'Kakashi', '带土': 'Obito',
  '斑': 'Madara', '鼬': 'Itachi', '止水': 'Shisui', '雏田': 'Hinata', '花火': 'Hanabi',
  '宁次': 'Neji', '天天': 'Tenten', '李洛克': 'Rock Lee', '凯': 'Guy', '我爱罗': 'Gaara',
  '手鞠': 'Temari', '勘九郎': 'Kankurō', '白': 'Haku', '再不斩': 'Zabuza', '迪达拉': 'Deidara',
  '蝎': 'Sasori', '飞段': 'Hidan', '角都': 'Kakuzu', '长门': 'Nagato', '小南': 'Konan',
  '鬼鲛': 'Kisame', '鹿丸': 'Shikamaru', '丁次': 'Chōji', '井野': 'Ino', '志乃': 'Shino',
  '牙': 'Kiba', '静音': 'Shizune', '阿斯玛': 'Asuma', '红豆': 'Anko', '伊鲁卡': 'Iruka',
  '木叶丸': 'Konohamaru', '大和': 'Yamato', '佐井': 'Sai', '团藏': 'Danzō', '兜': 'Kabuto',
  '手打': 'Teuchi', '水影': 'Mizukage', '雷影': 'Raikage', '土影': 'Tsuchikage', '风影': 'Kazekage',
  '照美冥': 'Mei Terumī', '达鲁伊': 'Darui', '半藏': 'Hanzō', '三船': 'Mifune', '千代': 'Chiyo',
};
const CN_SUFFIX = {
  '忍者之路': 'Road to Ninja', '仙子': 'Fada', '泳装': 'Swimsuit', '和服': 'Kimono',
  '百豪': 'Byakugō', '忍界大战': 'Guerra Ninja', '疾风': 'Shippūden', '新春': 'Ano Novo',
  '木叶': 'Konoha', '晓': 'Akatsuki', '传说': 'Lendário', '青年': 'Jovem Adulto', '少年': 'Jovem',
  '幼年': 'Infância', '秽土转生': 'Edo Tensei', '仙法': 'Senjutsu', '仙人': 'Sábio',
  '五影会谈': 'Cúpula dos Kage', '疾风传': 'Shippūden', '女忍者': 'Kunoichi', '元服': 'Cerimônia',
};

export async function translateAudit(state) {
  const ninjas = readJson(`${DATA}/ninjas.json`);
  const releases = readJson(`${DATA}/releases.json`);
  let fixed = 0;

  const guessName = (cn) => {
    let pt = cn.replace(/[【】\[\]]/g, ' ');
    for (const [cnK, ptK] of Object.entries(CN_CLANS)) pt = pt.split(cnK).join(ptK);
    const m = cn.match(/[【\[](.+?)[\】\]]/);
    const suffix = m ? CN_SUFFIX[m[1]] : null;
    return suffix ? `${pt.trim()} [${suffix}]` : pt.trim();
  };

  for (const n of ninjas) {
    if (!n.namePt && n.name) { n.namePt = guessName(n.name); n.machineTranslated = true; fixed++; }
  }
  for (const r of releases) {
    if (!r.namePt && r.name) { r.namePt = guessName(r.name); r.machineTranslated = true; fixed++; }
    if (!r.howPt && r.how) {
      r.howPt = r.how === '限定招募' ? 'Recrutamento Limitado (banner)'
        : r.how === '忍界远征' ? 'Expedição Ninja (modo F2P)'
        : /活动/.test(r.how) ? 'Evento (F2P)'
        : /商城|商店/.test(r.how) ? 'Loja'
        : /签到/.test(r.how) ? 'Check-in'
        : /组织/.test(r.how) ? 'Organização'
        : ''; if (r.howPt) fixed++;
    }
  }
  if (fixed > 0) { writeJson(`${DATA}/ninjas.json`, ninjas); writeJson(`${DATA}/releases.json`, releases); }

  const withPt = ninjas.filter((n) => n.namePt).length;
  const relWithPt = releases.filter((r) => r.namePt).length;
  const withSummary = ninjas.filter((n) => (n.summary || '').length > 8).length;
  state.coverage = {
    ...(state.coverage || {}),
    ninjaNamePtPct: Math.round((withPt / ninjas.length) * 100),
    releasesPtPct: Math.round((relWithPt / releases.length) * 100),
    kitSummaryPct: Math.round((withSummary / ninjas.length) * 100),
    autofixedThisRun: fixed,
  };
  const missing = ninjas.filter((n) => !n.namePt).slice(0, 8).map((n) => n.name);
  return {
    ok: true,
    changes: fixed > 0 ? [`${fixed} nome(s)/método(s) preenchido(s) automaticamente (flag machineTranslated)`] : ['cobertura de tradução estável'],
    summary: `nomes ${(state.coverage.ninjaNamePtPct)}% · releases ${(state.coverage.releasesPtPct)}% · kits ${(state.coverage.kitSummaryPct)}%${missing.length ? ` · sem PT: ${missing.join(', ')}` : ''}`,
  };
}

// ==================================================================
// AGENTE 6 — completeness-scan (obra vs jogo)
// ==================================================================
const FRANCHISE = [
  ['Naruto Uzumaki', '鸣人'], ['Sasuke Uchiha', '佐助'], ['Sakura Haruno', '小樱'], ['Kakashi Hatake', '卡卡西'],
  ['Kakashi (jovem)', '卡卡西'], ['Itachi Uchiha', '鼬'], ['Kisame Hoshigaki', '鬼鲛'], ['Obito Uchiha', '带土'],
  ['Madara Uchiha', '斑'], ['Hashirama Senju', '柱间'], ['Tobirama Senju', '扉间'], ['Hiruzen Sarutobi', '猿飞'],
  ['Minato Namikaze', '水门'], ['Kushina Uzumaki', '玖辛奈'], ['Jiraiya', '自来也'], ['Tsunade', '纲手'],
  ['Orochimaru', '大蛇丸'], ['Kabuto Yakushi', '兜'], ['Danzō Shimura', '团藏'], ['Shisui Uchiha', '止水'],
  ['Hinata Hyūga', '雏田'], ['Hanabi Hyūga', '花火'], ['Neji Hyūga', '宁次'], ['Hiashi Hyūga', '日足'],
  ['Rock Lee', '李洛克'], ['Might Guy', '凯'], ['Tenten', '天天'], ['Shikamaru Nara', '鹿丸'],
  ['Ino Yamanaka', '井野'], ['Chōji Akimichi', '丁次'], ['Asuma Sarutobi', '阿斯玛'], ['Kurenai Yūhi', '红'],
  ['Kiba Inuzuka', '牙'], ['Shino Aburame', '志乃'], ['Iruka Umino', '伊鲁卡'], ['Konohamaru', '木叶丸'],
  ['Anko Mitarashi', '红豆'], ['Yamato', '大和'], ['Sai', '佐井'], ['Shizune', '静音'],
  ['Gaara', '我爱罗'], ['Temari', '手鞠'], ['Kankurō', '勘九郎'], ['Rasa', '罗砂'],
  ['Zabuza Momochi', '再不斩'], ['Haku', '白'], ['Mei Terumī', '照美冥'], ['Ao', '青'],
  ['A (Raikage)', '艾'], ['Darui', '达鲁伊'], ['Cee', '西'], ['Ōnoki', '大野木'],
  ['Kurotsuchi', '黑土'], ['Akatsuchi', '赤土'], ['Deidara', '迪达拉'], ['Sasori', '蝎'],
  ['Hidan', '飞段'], ['Kakuzu', '角都'], ['Nagato / Pain', '长门'], ['Konan', '小南'],
  ['Yahiko', '弥彦'], ['Kaguya Ōtsutsuki', '辉夜'], ['Hagoromo', '羽衣'], ['Hamura', '羽村'],
  ['Black Zetsu / Zetsu', '绝'], ['Kabuto (sábio)', '兜'], ['Kimimaro Kaguya', '君麻吕'],
  ['Sound Four', '音忍四人众'], ['Tayuya', '多由也'], ['Kidōmaru', '鬼童丸'], ['Sakon/Ukon', '左近'],
  ['Jirōbō', '次郎坊'], ['Dosu', '斗须'], ['Zaku', '萨克'], ['Kin', '金'],
  ['Kurenai', '红'], ['Genma', '幻月'], ['Raidō', '雷同'], ['Ebisu', '惠比寿'],
  ['Teuchi (Ichiraku)', '手打'], ['Ayame', '阿菖'], ['Karin', '香燐'], ['Suigetsu', '水月'],
  ['Jūgo', '重吾'], ['Jiraiya (sábio)', '自来也'], ['Fukasaku', '深作'], ['Shima', '志麻'],
  ['Gamabunta', '蛤蟆文太'], ['Gamakichi', '蛤蟆吉'], ['Manda', '万蛇'], ['Katsuyu', '蛞蝓'],
  ['Aoda', '青蛇'], ['Kurama', '九喇嘛'], ['Shukaku', '守鹤'], ['Matatabi', '又旅'],
  ['Isobu', '矶抚'], ['Son Gokū', '孙悟空'], ['Kokuō', '穆王'], ['Saiken', '犀犬'],
  ['Chōmei', '重明'], ['Gyūki', '牛鬼'], ['Utakata', '泡沫'], ['Yugito Nii', '由木人'],
  ['Rōshi', '老紫'], ['Han', '汉'], ['Fū', '芙'], ['B', '奇拉比'],
  ['Hashirama (Edo)', '柱间'], ['Tobirama (Edo)', '扉间'], ['A (3º Raikage)', '三代目雷影'],
  ['Ginkaku/Kinkaku', '金角银角'], ['Chen', '陈'], ['Dan', '断'], ['Hanzō', '半藏'],
  ['Mifune', '三船'], ['Chiyo', '千代'], ['Ebizō', '海老藏'], ['Sasori (Hiruko)', '蝎'],
  ['Ino-Shika-Chō (trio)', '猪鹿蝶'], ['Torune', '托尔内'], ['Fū Yamanaka', '山中'],
  ['Tsunade (jovem)', '纲手'], ['Jiraiya (jovem)', '自来也'], ['Orochimaru (jovem)', '大蛇丸'],
  ['Ashura', '阿修罗'], ['Indra', '因陀罗'], ['Kaguya (protetor)', '辉夜'], ['Toneri', '舍人'],
  ['Urashiki', '浦式'], ['Momoshiki', '桃式'], ['Kinshiki', '金式'],
  ['Boruto', '博人'], ['Sarada', '佐良娜'], ['Mitsuki', '巳月'], ['Kawaki', '川木'],
  ['Himawari', '向日葵'], ['Shinki', '新木'], ['Yodo', '义堀'], ['Aruna', '阿润'],
  ['Denki', '电气'], ['Iwabee', '岩部'], ['Metal Lee', '金属李'], ['Sumire', '堇'],
];

// v7.46 — normalização de nome CN: 【】≡[], NFKC, sem espaços (a régua de
// variante depende disso: "迈特凯[忍界大战]" (print) ≡ "凯【忍界大战】" (banco)
// já que o prefixo de sobrenome não faz parte do nome oficial do jogo).
const normName = (s) => String(s || '').replace(/[【】]/g, (m) => (m === '【' ? '[' : ']')).normalize('NFKC').replace(/\s+/g, '');

// v7.46 BLOCO 1 — régua de VARIANTE. A régua antiga checava PERSONAGEM
// ("凯" existe? sim → Guy coberto) e nunca alarmava uma VARIANTE nova.
// A nova régua diffa a lista completa do SIMULADOR OFICIAL (mesma fonte que o
// motor espelha: getFormList) e da ESTAÇÃO ADMIN (getNinjaList, mais recente)
// contra o banco, VARIANTE A VARIANTE, por id oficial (ingameId) e por nome.
function variantRuler(ninjas) {
  const leaders = readJson(`${DATA}/leaders.json`);
  const byIngame = new Map(), byName = new Map(), byBankId = new Map();
  for (const n of ninjas) {
    if (n.ingameId) byIngame.set(String(n.ingameId), n);
    byName.set(normName(n.name), n);
    byBankId.set(String(n.id), n);
  }
  const leaderIds = new Set(leaders.map((l) => String(l.id)));

  const missing = [], nameFixes = [];
  // ---- fonte 1: estação admin (getNinjaList · research/pipeline) ----
  const adminFile = `${PIPE}/admin_ninja_list_latest.jsonp`;
  if (exists(adminFile)) {
    const raw = fs.readFileSync(adminFile, 'utf8');
    const m = raw.match(/getNinjaList\((.*)\)\s*$/s);
    const list = m ? JSON.parse(m[1]).list : [];
    for (const e of list) {
      const oid = String(e.rzwyID || '');
      const nm = normName(e.rzmc);
      if (byIngame.has(oid) || byName.has(nm)) continue;
      if (leaderIds.has(oid)) continue; // mains vivem em leaders.json
      missing.push({ source: 'admin', id: oid, name: e.rzmc, grade: e.rzpj || '', release: e.rzsxsj || '' });
    }
  }
  // ---- fonte 2: simulador oficial (getFormList · research/ninja_list_clean.json) ----
  const simFile = `${RESEARCH}/ninja_list_clean.json`;
  if (exists(simFile)) {
    const sim = readJson(simFile);
    for (const e of sim) {
      const sid = String(e.id || '');
      const nm = normName(e.name);
      if (byBankId.has(sid) || byName.has(nm)) continue;
      if (leaderIds.has(sid)) continue; // 5 mains (62-66): 疾风舞者/黑夜之刃/碧蓝之牙/红莲之瞳/赤色岩拳
      missing.push({ source: 'sim', id: sid, name: e.name, grade: e.game_grade || '', release: '' });
    }
  }
  // ---- resgate de nome: variante com nome ≡ mas sobrenome à frente? (nada automático: só reportar) ----
  return { missing, nameFixes };
}

export async function completenessScan(state) {
  const ninjas = readJson(`${DATA}/ninjas.json`);
  const releases = readJson(`${DATA}/releases.json`);
  const dbBlob = ninjas.map((n) => `${n.name}|${n.namePt || ''}`).join('\n');
  const relBlob = releases.map((r) => `${r.name}|${r.namePt || ''}`).join('\n');

  const inGame = [], missing = [];
  for (const [pt, cn] of FRANCHISE) {
    const cnHit = cn && dbBlob.includes(cn);
    const ptHit = pt.split(' ')[0].length > 3 && dbBlob.includes(pt.split(' ')[0]);
    if (cnHit || ptHit) {
      const variants = ninjas.filter((n) => (cn && n.name.includes(cn)) || (ptHit && (n.namePt || '').includes(pt.split(' ')[0]))).length;
      inGame.push({ pt, cn, variants: Math.max(variants, 1) });
    } else missing.push({ pt, cn, inCalendar: cn ? relBlob.includes(cn) : false });
  }

  // ---- v7.46: régua de VARIANTE (a régua que fecha a classe de buraco) ----
  const variant = variantRuler(ninjas);
  const variantMissing = variant.missing;
  const variantOk = variantMissing.length === 0;

  const report = {
    ranAt: brtNow(), checklistSize: FRANCHISE.length,
    inGame: inGame.length, missing: missing.length,
    missingList: missing.slice(0, 40),
    variantsSum: inGame.reduce((s, x) => s + x.variants, 0),
    // régua nova — toda variante oficial ausente do banco, com ID e nome CN
    variantRule: {
      ranAt: brtNow(),
      missingFromBank: variantMissing,
      missingCount: variantMissing.length,
      ok: variantOk,
      note: 'régua por VARIANTE contra a lista do simulador oficial (getFormList) + estação admin (getNinjaList) · mains (62-66) contam em leaders.json, não no banco',
    },
  };
  state.completeness = report;
  writeJson(`${PIPE}/completeness_report.json`, report);

  const notable = missing.filter((m) => !m.inCalendar).slice(0, 6).map((m) => m.pt);
  const vList = variantMissing.slice(0, 8).map((v) => `${v.id} ${v.name}`).join(' · ');
  return {
    ok: variantOk, // régua de variante é o gate; checklist da obra segue informativo
    changes: [
      `checklist da obra: ${inGame.length}/${FRANCHISE.length} presentes no jogo CN`,
      `régua de VARIANTE: ${variantMissing.length} variante(s) oficial(is) ausente(s) do banco${vList ? ` — ${vList}` : ' — banco em paridade com simulador+admin'}`,
    ],
    summary: `em jogo: ${inGame.length} · fora: ${missing.length} · variantes: ${report.variantsSum} · régua variante: ${variantOk ? '0 buraco' : `${variantMissing.length} ausente(s)`}`,
  };
}
