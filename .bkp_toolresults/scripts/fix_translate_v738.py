# -*- coding: utf-8 -*-
# v7.38 — repara VOCAB_CN (fechamento + cauda perdida) e aplica HOKU/JUTSU v7.38
import io

path = "src/lib/skillTranslate.ts"
s = io.open(path, encoding="utf-8").read()

# ---- 1) VOCAB_CN: restaurar cauda removida + fechar o objeto ----
tail = """  燃: ' queima ', 白: ' branco ', 缘: ' elo ', 累: ' acumula ',

  结算: ' resolve ', 分裂: ' divide ', 切换: ' troca ', 定身: ' imobilização ',
  暴伤: ' dano crítico ', 带刀: ' portador de lâmina ', 最高: ' máximo ',
  效: ' efeito ', 中: ' em ', 同: ' mesmo ', 能: ' pode ', 更: ' mais ',
  位: ' célula ', 段: ' golpe(s) ', 零: ' zero ', 持: ' mantém ',
  方: ' lado ', 翻: ' vira ', 身: ' corpo ', 分别: ' respectivamente ',
  月: ' lua ', 场战斗中: ' batalha ',
}
"""
broken_tail = "  燃: ' queima ', 白: ' branco ', 缘: ' elo ', 累: ' acumula ',\n\n"
assert broken_tail in s, "cauda quebrada não encontrada"
s = s.replace(broken_tail, tail, 1)

# ---- 2) HOKU_CN: 晶遁 ----
if "晶遁" not in s:
    s = s.replace("冰遁: 'Estilo Gelo',", "冰遁: 'Estilo Gelo', 晶遁: 'Estilo Cristal',", 1)

# ---- 3) JUTSU_CN: lote v7.38 de nomes canônicos ----
jutsu_add = """  水遁·: 'Estilo Água ·', 影缚: 'Prisão de Sombras',

  // v7.38 — rodada 5: nomes canônicos da comunidade BR (sonda de nomes)
  秘术: 'Arte Secreta', 幻术: 'Genjutsu', 忍法: 'Arte Ninja',
  式纸之舞: 'Dança do Papel', 操具: 'Manipulação de Armas', 地怨虞: 'Jiongu',
  回天: 'Kaiten', 水铁炮: 'Canhão de Água', 复原: 'Recuperação',
  八卦掌: 'Palma do Oito Trigramas', 守护八卦六十四掌: 'Palma Protetora dos 64 Trigramas',
  状态二: 'Estado 2', 云流: 'Fluxo de Nuvem', 寄坏虫: 'Insetos Kikai',
  傀儡: 'Marionete', 掌仙术: 'Arte Sábia da Palma', 痛天脚: 'Pé Celestial Dolorido',
  起爆粘土: 'Argila Explosiva', 肉弹战车: 'Tanque Humano', 超回复: 'Super Recuperação',
  鲆鲽: 'Hiramekarei', 火之意志: 'Vontade do Fogo', 灵化之术: 'Técnica do Espírito',
  忍者强化: 'Reforço Ninja', 别天神: 'Kotoamatsukami', 斩击: 'Golpe Cortante',
  潜影多蛇手: 'Mãos de Serpentes Sombrias', 吹飞: 'Sopro Impactante',
  魔镜冰晶: 'Cristais de Gelo Espelhados', 赤秘技: 'Arte Secreta Vermelha',
  操演: 'Manipulação', 苦无攻击: 'Ataque de Kunai', 木叶第一技师: 'Técnico Nº1 de Konoha',
  尾兽查克拉: 'Chakra de Bijū', 柔拳: 'Punho Suave', 水化之术: 'Técnica de Liquidação',
  水龙弹之术: 'Técnica do Projétil do Dragão de Água', 霞: 'Névoa Leve',
  镜返: 'Espelho Reverso', 驱地虫: 'Insetos Mineiros', 灰积烧: 'Queima de Cinzas',
  飞燕: 'Andorinha Voadora', 凤仙火之术: 'Técnica das Chamas Fênix',
  心乱身术: 'Técnica de Perturbação Mental', 查克拉吸收: 'Absorção de Chakra',
  魔笛: 'Flauta Mágica', 白秘技: 'Arte Secreta Branca', 超兽伪画: 'Pintura de Super Feras',
  活塞拳: 'Punho Pistão', 水冲波: 'Onda de Choque de Água', 青蛙追击: 'Perseguição do Sapo',
  不动训练: 'Treino Imóvel', 青蛙掩护: 'Cobertura do Sapo', 瞬身止水: 'Shisui, o Cintilante',
  封术吸印: 'Selamento Absorvedor', 色诱术: 'Técnica da Sedução', 激怒: 'Fúria',
  百豪之术: 'Técnica dos Cem Curas', 倍化重拳: 'Punho Multiplicado',
  倍化之术: 'Técnica de Multiplicação', 山椒鱼: 'Salamandra', 封印术: 'Arte de Selamento',
  万花筒: 'Kaleidoscópio', 柔步双狮拳: 'Punho Gêmeo dos Leões Suave',
  泳装: 'Praia', 拔刀术: 'Iaijutsu', 一心: 'Determinação', 武士的信念: 'Fé do Samurai',
  日晕之舞: 'Dança do Halo Solar', 凤仙火苦无: 'Kunai Fênix', 爱与和平: 'Amor e Paz',
  八尾外衣: 'Manto do Oito-Caudas', 雷犁热刀: 'Lâmina Térmica do Trovão',
  鲛肌: 'Samehada', 查克拉借用: 'Empréstimo de Chakra', 枷杭之术: 'Técnica da Corrente',
  鸦分身术: 'Clone de Corvos', 鸦舞: 'Dança dos Corvos', 佯攻: 'Ataque Falso',
  眼装甲: 'Armadura Ocular', 结界符: 'Talismã de Barreira', 水流鞭: 'Chicote de Água',
  水乱波: 'Ondas Caóticas de Água', 水龙三连弹之术: 'Três Projéteis do Dragão de Água',
  巧雾之术: 'Técnica da Névoa Hábil', 野心: 'Ambição', 谋略: 'Estratégia',
  之术: ' Jutsu', 之力: ' de Poder', 术: ' Jutsu', 刀: ' Lâmina', 超: 'Super ',
}
"""
jutsu_tail = "  水遁·: 'Estilo Água ·', 影缚: 'Prisão de Sombras',\n}"
assert jutsu_tail in s, "cauda do JUTSU_CN não encontrada"
s = s.replace(jutsu_tail, jutsu_add, 1)

io.open(path, "w", encoding="utf-8").write(s)
print("skillTranslate.ts reparado e estendido")
print("  VOCAB fechado:", "场战斗中: ' batalha ',\n}" in s)
print("  晶遁:", "晶遁: 'Estilo Cristal'" in s)
print("  JUTSU v7.38:", "泳装: 'Praia'" in s)
