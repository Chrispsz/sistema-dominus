#!/usr/bin/env python3
"""Find ninja ids for curated meta formations."""
import json

ninjas = json.load(open('/home/z/my-project/src/data/ninjas.json'))
leaders = json.load(open('/home/z/my-project/src/data/leaders.json'))

def find(term):
    res = [(n['id'], n['name'], n['namePt'], n['grade']) for n in ninjas if term in n['name']]
    return res

queries = ['鸣人[少年篇]','佐助[少年篇]','樱[少年篇]','伊鲁卡','阿斯玛','鹿丸[少年篇]','手鞠[少年篇]','井野[少年篇]',
           '宁次[少年篇]','李[少年篇]','牙[少年篇]','雏田[少年篇]','志乃[少年篇]','天天[少年篇]','丁次[少年篇]',
           '再不斩','白[','香燐','角都','勘九郎[少年篇]','鸣人[九尾查克拉]','卡卡西[暗部]','鼬[暗部]','红豆',
           '静音','我爱罗[少年篇]','凯','君麻吕','兜[疾风传]','马基','千代','自来也','纲手[五代火影]','大蛇丸',
           '手鞠[疾风传]','鹿丸[','水月','重吾','达鲁伊','希','萨姆依','艾','三代雷影','飞段','蝎[百机操演]','迪达拉[']
for q in queries:
    r = find(q)
    for x in r[:3]:
        print(x)
    print()
