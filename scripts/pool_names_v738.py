# -*- coding: utf-8 -*-
# v7.38 — nomes completos do pool do jogador + 5 Mains -> PT-BR consagrado;
# remove sufixos genéricos que criam híbridos (忍/斩/刀/攻击 no caminho de NOMES).
import io, re

path = "src/lib/skillTranslate.ts"
s = io.open(path, encoding="utf-8").read()

# 1) remover splicers do JUTSU_CN (mantidos no VOCAB para descrições)
for k in ["  断: ' Partida', 斩: 'Golpe', 忍: ' Ninja',\n", "  攻击: 'Ataque', "]:
    s = s.replace(k, "")
s = s.replace("乌鸦: 'Corvos', 攻击: 'Ataque', 尸骨脉: 'Pulso de Ossos',", "乌鸦: 'Corvos', 尸骨脉: 'Pulso de Ossos',")

# 2) lote completo de nomes do pool (âncora: fim do JUTSU_CN)
anchor = "  之术: ' Jutsu', 之力: ' de Poder', 术: ' Jutsu', 刀: ' Lâmina', 超: 'Super ',\n}"
assert anchor in s, "âncora do fim de JUTSU_CN não encontrada"
pool = """  之术: ' Jutsu', 之力: ' de Poder', 术: ' Jutsu', 刀: ' Lâmina', 超: 'Super ',

  // v7.38 — POOL DO JOGADOR + Mains: nomes completos (o mais visível do site)
  影分身大连弹: 'Clone das Sombras · Rajada Dupla', 起空脚: 'Chute Ascendente',
  踢飞: 'Chute Repulsor', 先发制人: 'Golpe Preventivo', 多重治愈术: 'Cura Múltipla',
  暴怒一击: 'Golpe de Fúria', 土遁·追牙之术: 'Estilo Terra · Perseguição Presa',
  雷切·双雷震: 'Raikiri · Duplo Trovão', 写轮眼·复制: 'Sharingan · Cópia',
  影子刺身术: 'Técnica do Espinho de Sombra', 战场的策士: 'Estrategista do Campo',
  部分倍化术·双拳槌: 'Multiplicação Parcial · Punho Duplo',
  秋道秘传·超回复: 'Segredo Akimichi · Super Recuperação', 兵粮丸: 'Pílula de Ração',
  落花之舞: 'Dança das Pétalas', 治愈术: 'Técnica de Cura', 通心之术: 'Comunhão Mental',
  手甲虫: 'Besouros de Braçadeira', 驱地虫·簇: 'Insetos Mineiros · Enxame',
  虫之铠: 'Armadura de Insetos', 牙通牙: 'Presa Perfurante', 兽人分身: 'Clone Bestial',
  珍贵的伙伴: 'Parceiro Precioso', 不屈: 'Inabalável', 弱者的命运: 'Destino dos Fracos',
  操具·天刃乱万: 'Manipulação de Armas · Lâminas Celestes', 忍具补充: 'Reposição de Equipamentos',
  正中靶心: 'Na Mosca', 傀儡·黑蚁: 'Marionete · Formiga Negra', 备用傀儡: 'Marionete de Reserva',
  风遁·旋风轰壁: 'Estilo Vento · Muralha de Vendaval', 三星扇之舞: 'Dança do Leque Triplo',
  掩护攻击: 'Ataque de Cobertura', 风遁·旋风术: 'Estilo Vento · Vendaval',
  大玉螺旋丸: 'Rasengan Maior', 激励之舞: 'Dança de Inspiração', 旋风之舞: 'Dança do Vendaval',
  击坠螺旋丸: 'Rasengan Aéreo', 风遁·风之连刃: 'Estilo Vento · Lâminas de Vento',
  治愈之舞: 'Dança Curativa', 超级色诱·后宫术: 'Técnica do Harém Suprema',
  女王气势: 'Ar de Rainha', 查克拉激活: 'Ativação de Chakra', 拔刀斩: 'Corte de Iaijutsu',
  雷遁铠甲: 'Armadura de Raio', 一闪: 'Corte Relâmpago', 雷光暗杀剑: 'Espada Assassina Elétrica',
  凝神: 'Concentração', 雷光奈落剑: 'Espada do Abismo Elétrico', 落叶斩: 'Corte da Folha Caindo',
  弦月斩: 'Corte de Lua Crescente', 战场的历练: 'Experiência de Campo',
  无双: 'Inigualável', 鬼人: 'Demônio', 武者的根性: 'Garra de Guerreiro',
  水遁·大鲛弹之术: 'Estilo Água · Projétil do Grande Tubarão', 治活再生术: 'Técnica de Reanimação',
  短刀斩: 'Corte de Adaga', 毒雾: 'Névoa Venenosa', 医疗心得: 'Conhecimento Médico',
  神经毒素: 'Neurotoxina', 淬毒: 'Arma Envenenada', 幻术·业火: 'Genjutsu · Fogo Infernal',
  火遁·豪龙火术: 'Estilo Fogo · Grande Dragão de Fogo', 魔幻·镜面幻巷: 'Genjutsu · Corredor Espelhado',
  火遁·苍炎术: 'Estilo Fogo · Chamas Azuis', 涅槃精舍术: 'Técnica do Templo Nirvana',
  火遁·爆风乱舞: 'Estilo Fogo · Dança Explosiva', 忍术支援: 'Suporte de Ninjutsu',
  红莲秘传: 'Segredo Carmesim', 易燃: 'Inflamável', 红莲绽放: 'Flor Carmesim',
  土遁·岩拳术: 'Estilo Terra · Punho de Rocha', 土遁·超岩拳术: 'Estilo Terra · Super Punho de Rocha',
  土遁·超轻重岩: 'Estilo Terra · Super Alívio de Peso', 木叶旋风: 'Furacão da Folha',
  土遁·硬化术: 'Estilo Terra · Endurecimento', 岩拳术·坠: 'Punho de Rocha · Queda',
  钢体: 'Corpo de Aço', 必胜之姿: 'Postura Vitoriosa', 弱点打击: 'Golpe no Ponto Fraco',
  土遁·多重硬化术: 'Estilo Terra · Endurecimento Múltiplo', 坚毅: 'Resiliência',
}"""
s = s.replace(anchor, pool, 1)

io.open(path, "w", encoding="utf-8").write(s)
print("pool block aplicado")
print("  splicers fora:", all(k not in s for k in [" 斩: 'Golpe'", " 忍: ' Ninja'", " 刀: ' Lâmina'", " 攻击: 'Ataque', "]))
