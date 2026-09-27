#!/usr/bin/env python3
"""Round 2: check more members for meta formations."""
import json

MOVE = {'30000053','30000054','30000055','30000056'}
ninja_list = json.load(open('/home/z/my-project/src/data/ninjas.json'))
ninjas = {n['id']: n for n in ninja_list}
leaders = {l['id']: l for l in json.load(open('/home/z/my-project/src/data/leaders.json'))}
CN = {'30000053':'Derrubado','30000054':'FlutBaixa','30000055':'FlutAlta','30000056':'Repulsão','combo10':'C10',
      '40000205':'Imobiliza','40000206':'Confusão','40000203':'SeloChakra','40000204':'Sono','40000101':'Ignição','40000102':'Veneno'}
def cn(s): return CN.get(s, s)

def find(term):
    return [(n['id'], n['name'], n['namePt'], n['grade']) for n in ninja_list if term in n['name']]

for q in ['蝎[百机','迪达拉','飞段','鼬[暗部]','宁次','雏田[少年篇]','李[少年篇]','天天[少年篇]','凯','君麻吕','兜[疾风传]','纲手[五代','静音','香燐','佐助[疾风传]','鸣人[疾风传]','樱[疾风传]','我爱罗[少年篇]','马基','手鞠[疾风传]','勘九郎[少年篇]','止水','大和','水门','波风水门','奇拉比','自来也','大蛇丸','红豆','佐井','志乃[少年篇]','牙[少年篇]']:
    for r in find(q)[:2]: print(r)
print()
print('='*40, 'CHASE DETAIL')
for nid in ['34','54','20','16','17','50','93','99','120','47','14','48','21','58','129','33','47','15','13','220','84','126','46','2','35','12','11','9','1','3','4','18','7','72','38','89','90','201','190','123']:
    if nid not in ninjas: continue
    n = ninjas[nid]
    ch = [(c['name'], [cn(t) for t in c['triggers']], [cn(e) for e in c['effects']], c['times']) for c in n['chases']]
    mv = [cn(e) for e in n['mystic']['effects']]
    ctrl = [cn(e) for e in (n['mystic']['effects']) if e.startswith('4000')]
    print(nid, n['namePt'], n['grade'], '| normal:', [cn(e) for e in n['normal']['effects']], '| mystic:', mv, '| chases:', ch)
