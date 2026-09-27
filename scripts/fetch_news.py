#!/usr/bin/env python3
"""Baixa e extrai o texto das notícias oficiais prioritárias (set/2026)."""
import json, re, subprocess, html as ihtml

ARTICLES = {
    '18878876': 'update_0924',
    '18863381': 'update_0917',
    '18853636': 'update_0910',
    '18849822': 'update_0902',
    '18848782': 'new_servers_sept',
    '18852354': 'server_merge_0921',
}

def fetch(nid, name):
    url = f"https://apps.game.qq.com/wmp/v3.1/public/searchNews.php?p0=102&source=web_pc&id={nid}"
    out = subprocess.run(['curl', '-s', url, '--max-time', '25'], capture_output=True).stdout
    try:
        raw = out.decode('utf-8', errors='ignore').strip()
        m = re.match(r'^var\s+searchObj\s*=\s*(\{.*)$', raw, re.S)
        if m:
            d, _ = json.JSONDecoder().raw_decode(m.group(1))
        else:
            d = json.loads(raw)
        msg = d.get('msg', {})
        content = msg.get('sContent', '') or msg.get('sDesc', '')
        title = msg.get('sTitle', '')
        txt = re.sub(r'<br\s*/?>', '\n', content)
        txt = re.sub(r'<[^>]+>', '', txt)
        txt = ihtml.unescape(txt)
        txt = re.sub(r'\n{3,}', '\n\n', txt).strip()
        path = f'research/news_{name}.txt'
        open(path, 'w', encoding='utf-8').write(f"TITULO: {title}\n\n{txt}")
        print(f"=== {title} (id {nid}) -> {path}, {len(txt)} chars")
        return txt
    except Exception as e:
        print(nid, 'ERRO', e)
        return ''

for nid, name in ARTICLES.items():
    fetch(nid, name)
