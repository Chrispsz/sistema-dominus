// ============================================================
// SISTEMA DOMINUS — TRADUTOR DE SKILL CN→PT (template-based)
// O jogo publica as skills em chinês com template rígido
// (对敌小队[3到4]体造成[80%]伤害...). Este módulo converte para
// a língua da comunidade BR, termo a termo, em PASSAS ordenadas:
// estados → regras específicas → verbos → vocabulário genérico.
// O que sobrar de CN permanece como REFERÊNCIA (achar no jogo).
// ============================================================

// ---------- estados / efeitos entre colchetes ----------
const ESTADO_CN: Record<string, string> = {
  南北·封禁: 'vedação Sul-Norte', 驱散护盾: 'dispersa escudos',
  黑九尾之力: 'Poder da Nove-Caudas Negra', 白绝附体: 'posse de White Zetsu',
  战场能量吸收: 'absorção de energia de campo', 战场能量传递: 'transmissão de energia de campo',
  倒地: 'derrubada', 小浮空: 'flutuação baixa', 大浮空: 'flutuação alta',
  击退: 'repulsão', 点燃: 'ignição', 中毒: 'veneno', 目盲: 'cegueira',
  麻痹: 'paralisia', 封穴: 'selo de chakra', 睡眠: 'sono',
  定身: 'imobilização', 混乱: 'confusão', 标记: 'marca', 虚弱: 'fraqueza',
  减速: 'lentidão', 恐惧: 'medo', 冻结: 'congelamento', 石化: 'petrificação',
  护盾: 'escudo', 打断: 'interrupção', 必中: 'acerto garantido',
  专注: 'concentração', 复活: 'renascimento', 封禁: 'vedação',
  净化: 'purificação', 突袭: 'assalto', 连击: 'combo',
  反击: 'contra-ataque', 闪避: 'esquiva', 融解: 'derretimento',
}

// ---------- vocabulário genérico (última passada, com espaços) ----------
const VOCAB_CN: Record<string, string> = {
  己方小队: ' o próprio esquadrão ', 已方小队: ' o próprio esquadrão ',
  敌方小队: ' o esquadrão inimigo ', 敌方: ' inimigo ', 对敌: ' ao inimigo ',
  小队: ' esquadrão ', 忍者: ' ninja ', 阵营: ' acampamento ',
  每回合: ' a cada rodada ', 回合开始时: ' no início da rodada ',
  回合结束时: ' no fim da rodada ', 行动前: ' antes de agir ',
  行动后: ' depois de agir ', 战斗开始时: ' no início da batalha ',
  首次: ' pela 1ª vez ', 释放: ' usa ', 触发: ' dispara ',
  获得: ' ganha ', 附加: ' aplica ', 同时: ' e também ',
  无法: ' não consegue ', 恢复: ' recupera ', 回复: ' recupera ',
  消耗量: ' o gasto ', 消耗: ' gasto ', 抽取: ' rouba ', 夺取: ' rouba ',
  暴击率: ' taxa de crítico ', 暴击: ' crítico ',
  增益: ' buff ', 减益: ' debuff ', 奥义: ' jutsu místico ',
  普攻: ' ataque normal ', 追打: ' persegue ', 伤害: ' dano ',
  抗性: ' resistência ', 防御: ' defesa ', 攻击: ' ataque ',
  体术: ' taijutsu ', 忍术: ' ninjutsu ', 查克拉: ' chakra ',
  目标: ' alvo ', 敌人: ' inimigos ', 至多: ' no máximo ',
  至少: ' no mínimo ', 大概率: ' grande chance de ',
  高概率: ' alta chance de ', 一定概率: ' chance de ', 概率: ' chance de ',
  必定: ' garante ', 回合: ' rodada ', 可叠加: ' (acumula) ',
  极大概率: ' chance enorme ', 极大: ' enorme ',
  每次: ' a cada ', 每: ' cada ', 最多: ' no máximo ',
  持续: ' por ', 额外: ' extra ', 女性: ' mulher ', 全部: ' todos ',
  全体: ' todo ', 成长: ' cresce ', 提升: ' + ', 降低: ' - ',
  减少: ' - ', 造成: ' causa ', 并: ' e ', 和: ' e ', 或: ' ou ',
  且: ' e ', 的: ' de ', 拥有: ' possui ', 在场时: ' em campo ',
  体忍: ' taijutsu/ninjutsu ', 不良状态: ' estados negativos ',
  生命值: ' vida ', 生命: ' vida ', 层: ' camada(s) ',
  连击: ' combo ', 驱散: ' dispersa ', 护盾: ' escudo ',
  必中: ' acerto garantido ', 自身: ' si ', 召唤: ' invocação ',
  冷却: ' recarga ', 受到: ' recebe ', 闪避: ' esquiva ',
  治疗: ' cura ', 选定: ' escolhido ', 最大: ' máximo ',
  随机: ' aleatório ', 此: ' este ', 施加: ' aplica ',
  免疫: ' imune a ', 防抗: ' def/res ', 战败: ' ao cair ',
  增加: ' aumenta ', 木叶: ' Konoha ', 结束时: ' no fim ',
  结束: ' fim ', 单位: ' unidade ', 随后: ' então ',
  使: ' faz ', 至: ' até ', 可: ' pode ', 数: ' nº ',
  次: ' vez ', 体: ' alvo(s) ', 时: ' quando ', 对: ' contra ',
  后: ' depois ', 为: ' como ',
  己方: ' próprio ', 叠加: ' acumula ', 角色: ' personagem ',
  本回合: ' nesta rodada ', 必杀: ' crítico ', 最低: ' mínimo ',
  敌: ' inimigo ', 改: ' muda ', 其: ' seu ', 下: ' próxima ',
  点: ' ', 个: ' ',
  复活: ' renascimento ', 自己: ' si ', 正面: ' à frente ',
  减免: ' redução de dano ', 用: ' usa ', 一横行: ' uma fileira ',
  分身: ' clone ', 结界: ' barreira ', 内: ' dentro de ',
  率: ' taxa ', 有: ' tem ',
  圈圈脸: ' Rosto Espiral ',
  神秘面具男: ' o Homem Mascarado ', 面具男: ' Homem Mascarado ',

  // ---------- v7.15 — cobertura da auditoria de tradução (top tokens residuais) ----------
  // compostos primeiro (VOCAB_RULES ordena por tamanho, mas evita colisões)
  水属性: ' elemento Água ', 火属性: ' elemento Fogo ', 风属性: ' elemento Vento ',
  雷属性: ' elemento Raio ', 土属性: ' elemento Terra ',
  全场: ' todo o campo ', 存在时: ' em campo ', 以外: ' exceto ',
  男性: ' homem ', 属性: ' elemento ',
  开启: ' abre ', 存在: ' existe ', 重启: ' reinicia ', 选中: ' escolhido ',
  技能: ' jutsu ', 存活: ' de pé ', 前排: ' fileiras da frente ',
  傀儡: ' marionete ', 觉醒: ' desperta ', 替换: ' substitui ', 剩余: ' restante ',
  当前: ' atual ', 立即: ' imediatamente ', 效果: ' efeito ', 值: ' valor ',
  则: ' então ', 倍: '× ', 及: ' e ', 与: ' e ', 非: ' não- ',
  无: ' sem ', 不: ' não ', 单: ' único ', 当: ' quando ',
  偶: ' par ', 奇: ' ímpar ', 除: ' exceto ', 之: ' de ', 本: ' esta ',
  者: ' ', 所: ' ', 己: ' próprio ', 该: ' este ', 若: ' se ',
  水: ' água ', 火: ' fogo ', 风: ' vento ',
  小浮空: ' flutuação baixa ', 大浮空: ' flutuação alta ', 击退: ' repulsão ',
  我方: ' o próprio ', 每当: ' sempre que ', 后触发: ' depois dispara ',

  // v7.15 — rodada 2 da auditoria (medida por frequência residual)
  整场战斗: ' toda a batalha ', 忍联合军: ' Aliança Shinobi ', 状态: ' estado ',
  刀技: ' técnica de lâmina ', 血量: ' vida ', 低于: ' abaixo de ', 击败: ' abate ',
  被打断: ' interrompido ', 总计: ' no total ', 五行: ' Cinco Elementos ',
  守护: ' protege ', 行动: ' age ', 携带: ' com ', 转化: ' converte ',
  吸血: ' roubo de vida ', 术: ' jutsu ', 攻: ' ataque ', 影: ' sombra ',
  在: ' em ', 人: ' ', 一: ' um ', 以: ' a partir de ', 量: ' quantidade ',
  极: ' extremo ', 将: ' vai ', 他: ' outro ', 雷: ' raio ', 损失: ' perde ',
  末: ' no fim ', 第: ' nº ', 再: ' novamente ', 全: ' todo ',
  被: ' é ', 标记: ' marcado ', 进行: ' executa ', 转: ' converte ',
  纯: ' puro ', 级: ' nível ', 门: ' portão ', 倒地: ' derrubada ',

  // nomes de ninjas citados DENTRO das descrições
  佐助: ' Sasuke ', 鸣人: ' Naruto ', 卡卡西: ' Kakashi ', 纲手: ' Tsunade ',
  我爱罗: ' Gaara ', 大蛇丸: ' Orochimaru ', 鼬: ' Itachi ', 小樱: ' Sakura ',
  雏田: ' Hinata ', 再不斩: ' Zabuza ', 自来也: ' Jiraiya ', 勘九郎: ' Kankurō ',
  奇拉比: ' Killer Bee ', 佩恩: ' Pain ', 长门: ' Nagato ', 带土: ' Obito ',

  // v7.15 — rodada 3 (final) da auditoria
  手位靠前: ' posições da frente ', 战斗开始: ' início da batalha ', 竖排: ' coluna vertical ',
  横排: ' fileira horizontal ', 达到: ' alcança ', 视作: ' conta como ',
  受击: ' ao ser atingido ', 进入: ' entra ', 提高: ' aumenta ', 形态: ' forma ',
  宇智波: ' Uchiha ', 心动: ' aciona ', 局战斗: ' batalha ',
  双: ' duplo ', 变: ' vira ', 破坏: ' quebra ', 角都: ' Kakuzu ',
  斑: ' Madara ', 艾: ' A ', 李: ' Lee ', 宁: ' Neji ', 秽土: ' Edo ',
  生: ' Tensei ', 尾兽: ' bijū ', 晓: ' Akatsuki ', 少年: ' jovem ',
  前: ' à frente ', 抗: ' resiste ', 满: ' cheio ', 外: ' fora ',
  会: ' vai ', 止: ' para ', 首: ' primeira ', 名: ' nome ', 清: ' limpa ',
  具: ' ', 飞: ' voador ', 等: ' e outros ', 但: ' mas ',
  排: ' fileira ', 移: ' move ', 开始: ' início ', 打断: ' interrompe ',

  // v7.15 — rodada 4 (fechamento): nomes próprios + termos finais
  // (NOTA: '遁' fica FORA do vocabulário — é o HOKU_CN que traduz 水遁/火遁/
  //  木遁... dentro dos colchetes como 'Estilo Água/Fogo/Madeira')
  手位靠后: ' posições de trás ', 玖辛奈: ' Kushina ', 赤丸: ' Akamaru ',
  扉间: ' Tobirama ', 井野: ' Ino ', 丁: ' Chōji ', 天天: ' Tenten ',
  猿魔: ' Enma ', 兜: ' Kabuto ', 黑炎: ' chamas negras ', 虫沼: ' pântano de insetos ',
  优先: ' prioriza ', 结印: ' selo de mão ', 磁化: ' magnetiza ', 禁锢: ' aprisiona ',
  震伤: ' dano de impacto ', 灵感: ' inspiração ', 荷载: ' carga ', 劫脉: ' veia de assalto ',
  直到: ' até ', 永久: ' permanente ', 命中: ' acerto ', 成功: ' com sucesso ',

  // v7.38 — rodada 5 (sonda de cobertura sobre os 346 kits)
  须佐能乎: ' Susanoo ', 初始: ' inicial ', 阵亡: ' ao cair ', 加成: ' bônus ',
  继承: ' herda ', 反弹给: ' reflete para ', 诅咒: ' maldição ', 感电: ' choque ',
  鹿丸: ' Shikamaru ', 志乃: ' Shino ', 场上: ' em campo ', 上限: ' teto ',
  沐光: ' banho de luz ', 累计: ' acumula ', 断刀: ' lâmina partida ',
  百分比: ' por cento ', 鼓舞: ' inspira ', 提供: ' fornece ', 封印: ' selamento ',
  仍: ' ainda ', 手鞠: ' Temari ', 大野木: ' Ōnoki ', 五种: ' cinco tipos ',
  动物: ' animais ', 原子分离: ' separação atômica ', 柱间: ' Hashirama ',
  树缚: ' aprisiona na árvore ', 照美冥: ' Mei Terumī ', 周围: ' ao redor ',
  蛞蝓: ' lesma ', 野原琳: ' Rin Nohara ', 霸体: ' Super Armadura ',
  玉璧: ' orbe ', 玉: ' orbe ', 到: ' até ', 牙: ' presa ', 毒: ' veneno ',
  凯: ' Guy ', 幻: ' ilusão ', 混乱: ' confusão ', 击: ' golpe ',
  土: ' terra ', 队: ' esquadrão ', 只: ' apenas ', 都: ' todos ',
  燃: ' queima ', 白: ' branco ', 缘: ' elo ', 累: ' acumula ',

  结算: ' resolve ', 分裂: ' divide ', 切换: ' troca ', 定身: ' imobilização ',
  暴伤: ' dano crítico ', 带刀: ' portador de lâmina ', 最高: ' máximo ',
  效: ' efeito ', 中: ' em ', 同: ' mesmo ', 能: ' pode ', 更: ' mais ',
  位: ' célula ', 段: ' golpe(s) ', 零: ' zero ', 持: ' mantém ',
  方: ' lado ', 翻: ' vira ', 身: ' corpo ', 分别: ' respectivamente ',
  月: ' lua ', 场战斗中: ' batalha ',
}

// ---------- prefixos de elemento em nomes de jutsu ----------
const HOKU_CN: Record<string, string> = {
  秽土转生: 'Edo Tensei', 须佐能乎: 'Susanoo',
  水遁: 'Estilo Água', 火遁: 'Estilo Fogo', 风遁: 'Estilo Vento',
  雷遁: 'Estilo Raio', 土遁: 'Estilo Terra', 木遁: 'Estilo Madeira',
  沸遁: 'Estilo Fervura', 熔遁: 'Estilo Fusão', 冰遁: 'Estilo Gelo', 晶遁: 'Estilo Cristal',
  磁遁: 'Estilo Magnetismo', 爆遁: 'Estilo Explosão', 岚遁: 'Estilo Vendaval',
  灼遁: 'Estilo Escaldadura', 尘遁: 'Estilo Partícula', 阴遁: 'Estilo Yin',
  阳遁: 'Estilo Yang',
}

// ---------- nomes de jutsu conhecidos ----------
const JUTSU_CN: Record<string, string> = {
  体术攻击: 'Ataque de Taijutsu', 查克拉汲取: 'Extração de Chakra',
  九面苏婆诃: 'Nove-Faces · Svaha', 九面兽: 'Nove-Faces',
  南北三: 'Sul-Norte 3', 朱青空: 'Céu Escarlate', 白玉: 'Jade Branca',
  螺旋丸: 'Rasengan', 影分身: 'Clone das Sombras', 尾兽玉: 'Bijūdama',
  千鸟: 'Chidori', 雷切: 'Raikiri', 飞雷神: 'Deus Voador do Trovão',
  神威: 'Kamui', 天照: 'Amaterasu', 月读: 'Tsukuyomi',
  融合之力: 'Poder da Fusão', 神树之子: 'Filho da Árvore Divina',
  千手怒连拳: 'Mil Mãos de Punhos Furiosos', 千手: 'Mil Mãos',
  千压掌: 'Palma Compressora', 扦插之术: 'Técnica da Estaca',
  木棘壁: 'Muralha de Espinhos', 怒连拳: 'Punhos Furiosos',
  青龙掌: 'Palma do Dragão Azul', 雾里看花: 'Névoa Ilusória',
  豪火球: 'Grande Bola de Fogo', 八门遁甲: 'Oito Portões',
  写轮眼: 'Sharingan', 白眼: 'Byakugan', 咒印: 'Selo Amaldiçoado',
  仙法: 'Arte Sábia', 六道: 'Seis Caminhos', 轮回眼: 'Rinnegan',
  // v7.15 — nomes frequentes nas skills dos 346
  大螺旋轮虞: 'Grande Rotação Espiral', 通灵: 'Invocação', 秘传: 'Secreta',
  八咫鸦: 'Yatagarasu', 须佐能乎·: 'Susanoo ·', 天照·: 'Amaterasu ·',
  加具土命: 'Kagutsuchi', 神罗天征: 'Shinra Tensei', 万象天引: 'Bansho Ten-in',
  地爆天星: 'Chibaku Tensei', 尾兽化: 'Bijū Mode', 查克拉手术: 'Cirurgia de Chakra',
  软体改造: 'Corpo Elástico', 水遁·: 'Estilo Água ·', 影缚: 'Prisão de Sombras',
  // v7.38 — rodada 6: fechamento dos tokens topo da sonda
  魔幻: 'Genjutsu', 查克拉: 'Chakra', 多重: 'Múltiplo', 水分身: 'Clone de Água',
  镰鼬: 'Foice-de-Vento', 雾隐: 'Névoa Ocultante', 尾兽: 'Bijū',
  八卦空掌: 'Palma Aérea do Oito Trigramas', 八卦六十四掌: '64 Palmas do Oito Trigramas',
  樱花冲: 'Investida de Cerejeira', 海市蜃楼: 'Miragem', 咒: 'Maldição',
  不死之身: 'Corpo Imortal', 重击: 'Golpe Pesado', 表莲华: 'Lótus Frontal',
  里莲华: 'Lótus Oculta', 手里剑: 'Shuriken', 木叶升风: 'Vento Ascendente de Konoha',
  土陵团子: 'Bolão de Terra', 乌鸦: 'Corvos', 尸骨脉: 'Pulso de Ossos',
  宇智波流: 'Estilo Uchiha', 心转身: 'Troca de Mentes', 神乐心眼: 'Olho da Mente Kagura',
  特殊体质: 'Constituição Especial', 青年三忍: 'Três Sannin Jovens',
  影刺: 'Espinhos de Sombra', 虫躯: 'Corpo de Insetos', 花火流: 'Estilo Faísca',
  怪力: 'Força Bruta', 九尾: 'Nove-Caudas', 横扫: 'Varredura Lateral',
  心脏夺取: 'Arrancada de Coração', 影子模仿: 'Imitação de Sombra',
  部分倍化: 'Multiplicação Parcial', 崩天击: 'Golpe Despedaçador',
  夏日出击: 'Investida de Verão', 小队集结: 'Reunião de Esquadrão',
  四本贯手: 'Quatro Palmas Perfurantes', 恢复: 'Recuperação',
  感知: 'Percepção', 决意: 'Resolução', 结界: 'Barreira', 鼓舞: 'Inspiração',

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
  之术: ' Jutsu', 之力: ' de Poder', 术: ' Jutsu', 超: 'Super ',

  // v7.38 — POOL DO JOGADOR + Mains: nomes completos (o mais visível do site)
  影分身大连弹: 'Clone das Sombras · Rajada Dupla', 起空脚: 'Chute Ascendente',
  踢飞: 'Chute Repulsor', 先发制人: 'Golpe Preventivo', 多重治愈术: 'Cura Múltipla',
  暴怒一击: 'Golpe de Fúria', 追牙之术: 'Perseguição Presa',
  双雷震: 'Raikiri · Duplo Trovão', 写轮眼·复制: 'Sharingan · Cópia',
  影子刺身术: 'Técnica do Espinho de Sombra', 战场的策士: 'Estrategista do Campo',
  秋道秘传: 'Segredo Akimichi', 兵粮丸: 'Pílula de Ração',
  落花之舞: 'Dança das Pétalas', 治愈术: 'Técnica de Cura', 通心之术: 'Comunhão Mental',
  手甲虫: 'Besouros de Braçadeira', 驱地虫·簇: 'Insetos Mineiros · Enxame',
  虫之铠: 'Armadura de Insetos', 牙通牙: 'Presa Perfurante', 兽人分身: 'Clone Bestial',
  珍贵的伙伴: 'Parceiro Precioso', 不屈: 'Inabalável', 弱者的命运: 'Destino dos Fracos',
  天刃乱万: 'Manipulação de Armas · Lâminas Celestes', 忍具补充: 'Reposição de Equipamentos',
  正中靶心: 'Na Mosca', 傀儡·黑蚁: 'Marionete · Formiga Negra', 备用傀儡: 'Marionete de Reserva',
  旋风轰壁: 'Muralha de Vendaval', 三星扇之舞: 'Dança do Leque Triplo',
  掩护攻击: 'Ataque de Cobertura', 风遁·旋风术: 'Estilo Vento · Vendaval',
  大玉螺旋丸: 'Rasengan Maior', 激励之舞: 'Dança de Inspiração', 旋风之舞: 'Dança do Vendaval',
  击坠螺旋丸: 'Rasengan Aéreo', 风遁·风之连刃: 'Estilo Vento · Lâminas de Vento',
  治愈之舞: 'Dança Curativa', 超级色诱·后宫术: 'Técnica do Harém Suprema',
  女王气势: 'Ar de Rainha', 查克拉激活: 'Ativação de Chakra', 拔刀斩: 'Corte de Iaijutsu',
  雷遁铠甲: 'Armadura de Raio', 一闪: 'Corte Relâmpago', 雷光暗杀剑: 'Espada Assassina Elétrica',
  凝神: 'Concentração', 雷光奈落剑: 'Espada do Abismo Elétrico', 落叶斩: 'Corte da Folha Caindo',
  弦月斩: 'Corte de Lua Crescente', 战场的历练: 'Experiência de Campo',
  无双: 'Inigualável', 鬼人: 'Demônio', 武者的根性: 'Garra de Guerreiro',
  大鲛弹之术: 'Projétil do Grande Tubarão', 治活再生术: 'Técnica de Reanimação',
  短刀斩: 'Corte de Adaga', 毒雾: 'Névoa Venenosa', 医疗心得: 'Conhecimento Médico',
  神经毒素: 'Neurotoxina', 淬毒: 'Arma Envenenada', 幻术·业火: 'Genjutsu · Fogo Infernal',
  豪龙火术: 'Grande Dragão de Fogo', 魔幻·镜面幻巷: 'Genjutsu · Corredor Espelhado',
  苍炎术: 'Chamas Azuis', 涅槃精舍术: 'Técnica do Templo Nirvana',
  爆风乱舞: 'Dança Explosiva', 忍术支援: 'Suporte de Ninjutsu',
  红莲秘传: 'Segredo Carmesim', 易燃: 'Inflamável', 红莲绽放: 'Flor Carmesim',
  岩拳术: 'Punho de Rocha', 土遁·超岩拳术: 'Super Punho de Rocha',
  超轻重岩: 'Super Alívio de Peso', 木叶旋风: 'Furacão da Folha',
  硬化术: 'Endurecimento', 岩拳术·坠: 'Punho de Rocha · Queda',
  钢体: 'Corpo de Aço', 必胜之姿: 'Postura Vitoriosa', 弱点打击: 'Golpe no Ponto Fraco',
  多重硬化术: 'Endurecimento Múltiplo', 坚毅: 'Resiliência',
  火影忍者忍者新世代: 'Naruto OL: Nova Geração Ninja', 经验试炼: 'Provação de EXP',
  斗祭战场: 'Arena do Torneio', 双生试炼: 'Provação Gêmea', 月满金秋: 'Festival do Outono',
  忍界远征: 'Expedição Ninja', 时空间: 'Espaço-Tempo', 玄猫: 'Gato Negro', 幽冥: 'Escuridão',
  深作: 'Fukasaku', 蛤蟆寅: 'Sapo-Tigre', 小蛞蝓: 'Mini-Lesma',
  五行: 'Cinco Elementos', 非预制现做美味: 'Delícia Feita na Hora', 备膳: 'Preparo',
  被动: 'Passiva', 封禁: 'Vedação', 即食美味: 'Delícia Pronta', 美味: 'Delícia',
  好女儿好帮手: 'Boa Filha, Boa Ajudante', 看板娘菖蒲: 'Garota-Propaganda Ayame',
  厨忍新赛场: 'Novo Palco do Ninja-Chef', 代金券发放: 'Distribuição de Cupons',
  传说之食谱: 'Receita Lendária', 传说: 'Lenda', 食谱: 'Receita',
  擀面杖: 'Rolo de Massa', 柔拳法: 'Punho Suave', 八卦空狮掌: 'Palma do Leão Vazio',
  照君: 'Iluminação', 环月: 'Anel da Lua', 辉: 'Brilho Puro', 循光: 'Ciclo de Luz',
  圆缺: 'Ciclo da Lua', 贯: 'Perfurante', 照月: 'Iluminação da Lua',
  炫技: 'Exibição', 薄赠: 'Pequeno Presente', 烬香: 'Brasa Aromática',
  洒脱: 'Descontraído', 撩拨: 'Provocação', 风情: 'Charme',
  微信: 'WeChat', 忍者之路: 'Road to Ninja', 八岐大蛇: 'Orochi de Oito Cabeças',
  阵容: 'formação', 口令码: 'código de resgate', 日向花火: 'Hanabi Hyūga',
  仙子: 'fada', 通灵兽: 'invocação', 贯月: 'Perfurante da Lua',
  手位: 'posição', 组织护送: 'Escolta da Guilda', 福利: 'Benefícios',
  瞬身: 'Corpo Cintilante', 黑九尾: 'Nove-Caudas Negra',
  南北·封禁: 'Vedação Sul-Norte', 火影忍者OL吧: 'Tieba Naruto OL',
  玄: 'Negro',

  火影忍者: 'Naruto OL',





  旋风术: 'Vendaval', 风之连刃: 'Lâminas de Vento', 千鸟刀: 'Chidori Lâmina',
  铠甲: 'Armadura', 手里剑攻击: 'Ataque de Shuriken', 傀儡攻击: 'Ataque de Marionete',
  查克拉手术刀: 'Bisturi de Chakra', 手里剑影分身术: 'Clone de Sombras de Shuriken',
  影分身之术: 'Técnica do Clone das Sombras',


  双拳槌: 'Multiplicação Parcial · Punho Duplo',}

// ---------- regex de descrição, EM ORDEM (específico → genérico) ----------
const DES_RULES: [RegExp, string][] = [
  // 必杀 (crítico do místico) — vem em {} ou []
  [/[{[]必杀时伤害提升(\d+)%[}\]]/g, ' {no crítico: dano +$1%} '],
  [/[{[]必杀时必中[}\]]/g, ' {no crítico: acerto garantido} '],
  [/[{[]必杀时([^}\]]*)[}\]]/g, ' {no crítico: $1} '],
  // alvos com quantidade
  [/对敌阵营\[(\d+)到(\d+)\]体/g, ' a [$1–$2] alvos do acampamento inimigo '],
  [/对敌(方)?小队\[(\d+)到(\d+)\]体(目标)?/g, ' a [$2–$3] alvos do esquadrão inimigo '],
  [/对敌(方)?小队\[(\d+)\]体(目标)?/g, ' a [$2] alvos do esquadrão inimigo '],
  [/对敌方小队\[前(\d+)排\]敌人/g, ' às [$1 primeiras fileiras] do esquadrão inimigo '],
  [/对(正面|面前)敌(人|方)/g, ' aos inimigos à frente '],
  [/对敌小队全体/g, ' todo o esquadrão inimigo '],
  [/对全体敌(人|方)/g, ' todos os inimigos '],
  [/对选定(敌人|目标)/g, ' no alvo escolhido '],
  [/选定目标/g, ' no alvo escolhido '],
  [/对自身/g, ' em si '],
  [/对己方小队/g, ' no próprio esquadrão '],
  [/对敌小队/g, ' ao esquadrão inimigo '],
  [/对敌方(单位|忍者)/g, ' no inimigo '],
  // controle de chakra / ações fortes
  [/并使目标本回合内无法恢复查克拉/g, ' e impede o alvo de recuperar chakra nesta rodada '],
  [/使目标本回合内无法恢复查克拉/g, ' impede o alvo de recuperar chakra nesta rodada '],
  [/并\[?夺取\]?全部普攻次数/g, ' e rouba TODOS os ataques normais '],
  // chase: recarga / chakra / limites (conteúdo OBRIGATÓRIO no colchete)
  [/同时奥义冷却减\[?(\d+)\]?/g, ' e reduz [$1] de recarga do místico '],
  [/奥义冷却减\[?(\d+)\]?/g, ' recarga do místico -$1 '],
  [/并回复\[?(\d+)\]?点查克拉/g, ' e recupera [$1] de chakra '],
  [/回复\[?(\d+)\]?点(查克拉|生命值?)/g, ' recupera [$1] de $2 '],
  [/抽取目标\[?(\d+)\]?点查克拉/g, ' rouba [$1] de chakra do alvo '],
  [/每回合至多触发\[?(\d+)\]?次/g, ' dispara até [$1]× por rodada '],
  [/至多触发\[?(\d+)\]?次/g, ' dispara no máximo [$1]× '],
  // disparos com referência de jutsu entre colchetes
  [/偶数回合开始时触发\[([^\]]+)\]/g, ' no início das rodadas pares, dispara [$1] '],
  [/偶数回合开始时触发/g, ' no início das rodadas pares, dispara '],
  [/每回合首次行动前触发\[([^\]]+)\]/g, ' antes da 1ª ação de cada rodada, dispara [$1] '],
  [/每回合首次行动前触发/g, ' antes da 1ª ação de cada rodada, dispara '],
  [/正面敌方小队每回合首次释放\[?奥义\]?后触发/g, ' dispara após o 1º místico inimigo da rodada '],
  [/敌方小队每回合首次释放\[?奥义\]?后触发/g, ' dispara após o 1º místico inimigo da rodada '],
  [/并给最后一个行动的单位附加\[([^\]]+)\]/g, ' e aplica [$1] no último que agiu '],
  [/给最后一个行动的单位附加/g, ' aplica no último que agiu '],
  // passivas comuns
  [/此忍者拥有\[([^\]]+)\]，/g, ' este ninja possui [$1]; '],
  [/此忍者拥有\[([^\]]+)\]/g, ' este ninja possui [$1] '],
  [/己方小队忍者拥有\[?(\d+)%\]?的忍术吸血/g, ' ninjas do próprio esquadrão têm [$1%] de roubo de vida de ninjutsu '],
  [/每次消耗查克拉时成长\[([^\]]+)\]的忍术和暴击率/g, ' a cada chakra gasto, cresce [$1] de ninjutsu e crítico '],
  [/暴击率最多成长至\[?(\d+)%\]?/g, ' crítico cresce até no máximo [$1%] '],
  [/之后已方小队忍者获得\[?(\d+)\]?次额外追打次数/g, ' então o próprio esquadrão ganha +[$1] chase '],
  [/获得\[?(\d+)\]?次额外追打次数/g, ' ganha +[$1] chase '],
  [/免疫\[([^\]]+)\]以外的不良状态/g, ' imune a estados negativos, exceto [$1] '],
  [/己方小队拥有\[([^\]]+)\]的忍者攻击/g, ' ninjas do próprio esquadrão com [$1] atacam '],
  [/降低目标\[?(\d+)%\]?抗性（可叠加）/g, ' reduz [$1%] de resistência do alvo (acumula) '],
  [/降低目标\[?(\d+)%\]?(抗性|防御|忍术|体术)/g, ' reduz [$1%] de $2 do alvo '],
  [/小队每有1个女性忍者，奥义目标数\[?(\+\d+)\]?/g, ' por ninja mulher no esquadrão, o místico ganha [$1] alvos '],
  [/小队内女性忍者普攻时，(.{1,12})成长\[?(\d+)%\]?体术和忍术/g, ' quando uma ninja mulher do esquadrão ataca normal, $1 cresce [$2%] de taijutsu e ninjutsu '],
  [/己方小队至多\[?(\d+)\]?体(.)属性忍者获得\[?(\d+)%\]?忍术和体术增益/g, ' até [$1] ninjas de $2 do próprio esquadrão ganham [$3%] de ninjutsu e taijutsu '],
  [/，持续\[?(\d+)\]?回合/g, ', por [$1] rodadas '],
  [/持续\[?(\d+)\]?回合/g, ' por [$1] rodadas '],
  [/（可叠加）/g, ' (acumula) '],
  [/（/g, ' ( '], [/）/g, ' ) '],
  [/(\d+)到(\d+)/g, '$1–$2'],
  [/(\d+)至(\d+)/g, '$1–$2'],
  [/(\d+)层/g, '$1 camada(s)'],
  // dano — depois das específicas
  [/造成\[?(\d+)%\]?(的)?伤害/g, ' causa [$1%] de dano '],
  // probabilidade + estado (estado já traduzido nesta altura)
  [/大概率造成\[([^\]]+)\]/g, ' grande chance de [$1] '],
  [/高概率造成\[([^\]]+)\]/g, ' alta chance de [$1] '],
  [/一定概率造成\[([^\]]+)\]/g, ' chance de [$1] '],
  [/必定造成\[([^\]]+)\]/g, ' garante [$1] '],
  [/附带\[([^\]]+)\]/g, ' aplica [$1] '],
  [/附带/g, ' aplica '],
]

const VOCAB_RULES: [RegExp, string][] = Object.entries(VOCAB_CN)
  .sort((a, b) => b[0].length - a[0].length)
  .map(([cn, pt]) => [new RegExp(cn, 'g'), pt] as [RegExp, string])

const CJK = /[\u4e00-\u9fff]/

/** Traduz [estado] entre colchetes ANTES das regras de verbo. */
function translateBracketedStates(s: string): string {
  const keys = Object.keys(ESTADO_CN).sort((a, b) => b.length - a.length)
  for (const k of keys) s = s.split(`[${k}]`).join(`[${ESTADO_CN[k]}]`)
  return s
}

/** Colchetes restantes com CN = referência de jutsu: traduz o que for conhecido. */
function translateResidualBrackets(s: string): string {
  return s.replace(/\[([^[\]]*[\u4e00-\u9fff][^\]]*)\]/g, (_m, inner: string) => {
    let t = inner
    for (const [cn, pt] of Object.entries(HOKU_CN)) t = t.split(cn).join(pt)
    for (const [cn, pt] of Object.entries(JUTSU_CN).sort((a, b) => b[0].length - a[0].length)) t = t.split(cn).join(pt)
    return ` [${t.replace(/·\s*·/g, '·').replace(/·/g, ' · ').trim()}] `
  })
}

/** Descrição de skill CN → PT (multi-passada; CN restante = referência). */
export function ptSkillDes(des: string): string {
  if (!des) return ''
  let out = translateBracketedStates(des)
  for (let pass = 0; pass < 3; pass++) {
    const before = out
    for (const [re, rep] of DES_RULES) out = out.replace(re, rep)
    if (out === before) break
  }
  for (const [re, rep] of VOCAB_RULES) out = out.replace(re, rep)
  out = translateResidualBrackets(out)
  return out
    // colchetes só ficam quando guardam referência CN; estado já traduzido vai limpo
    .replace(/\[([^\[\]]*)\]/g, (m: string, inner: string) => (new RegExp(CJK).test(inner) ? m : inner))
    .replace(/([a-zà-ÿāīūēōǎǐǒǔ])([A-ZÀ-ÝĀĪŪĒŌ])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .replace(/，/g, ', ').replace(/。/g, '. ').replace(/、/g, ', ')
    .replace(/\s+([,.)}])/g, '$1').replace(/([{(\[])\s+/g, '$1')
    .replace(/\s+de\s+de\s+/g, ' de ')
    .trim()
}

/** Nome de skill CN → PT (estilo + jutsus conhecidos; nome único fica como referência). */
export function ptSkillName(name: string): string {
  let s = name.replace(/[【】]/g, '')
  for (const [cn, pt] of Object.entries(HOKU_CN)) s = s.split(cn).join(pt)
  for (const [cn, pt] of Object.entries(JUTSU_CN).sort((a, b) => b[0].length - a[0].length)) s = s.split(cn).join(pt)
  return tidyName(s)
}

const CJK_RUN = /[\u4e00-\u9fff]+/g

/** v8.2 — acabamento do nome traduzido: palavras coladas pela troca de vocabulário
 *  (尾兽重击 → "BijūGolpe Pesado" → "Bijū Golpe Pesado"), sobra CN no meio do nome
 *  ("Estilo Raio Chakra模式" → "Estilo Raio Chakra") e pontuação órfã. Nome 100% CN
 *  (sem tradução) fica como veio — é a referência para achar no jogo. */
function tidyName(s: string): string {
  let out = s
    .replace(/([a-zà-ÿāīūēōǎǐǒǔńḿ])([A-ZÀ-ÝĀĪŪĒŌ])/g, '$1 $2')
    .replace(CJK_RUN, ' ')
  if (out.replace(/\s/g, '') === '') out = s
  return out
    .replace(/·\s*·/g, '·').replace(/·/g, ' · ')
    .replace(/\(\s*\)/g, '').replace(/\[\s*\]/g, '')
    .replace(/\s+([,.)\]])/g, '$1').replace(/([(\[])\s+/g, '$1')
    .replace(/(\s·\s)+/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/** Residuo CN em contagem de chars (para o UI decidir mostrar o original). */
export function cnResidual(s: string): number {
  return (s.match(new RegExp(CJK, 'g')) || []).length
}

// ---------- resumo PT gerado da estrutura do kit ----------
interface NinjaLite {
  summary?: string
  grade: string
  element: string
  mystic?: { des?: string }
  chases?: { times?: number; des?: string }[]
  passives?: unknown[]
}

function extractTargets(des: string): string | null {
  const m = /\[(\d+)–(\d+)\] alvos|\[(\d+)\] alvos/.exec(des)
  return m ? (m[2] ? `${m[1]}–${m[2]}` : (m[3] ?? m[1])) : null
}

/** Linha "Lançado em X via Y. Papel: Z." em PT; se o summary for prosa CN, gera da estrutura. */
export function ptSummary(n: NinjaLite): string {
  const s = (n.summary || '').trim()
  if (s && !/[\u4e00-\u9fff]/.test(s)) return s
  const bits: string[] = [`${n.grade} · ${n.element}`]
  const mdes = ptSkillDes(n.mystic?.des || '')
  const tgt = extractTargets(mdes)
  if (tgt) bits.push(`místico em ${tgt} alvos`)
  const st = (n.mystic?.des || '').match(/\[([^\]]+)\]/g)
  if (st && st.length) bits.push(st.slice(0, 2).map(x => x.replace(/[[\]]/g, '')).join(' + '))
  const c = n.chases && n.chases.length
    ? `chase ${n.chases.reduce((a, x) => a + (x.times || 1), 0)}×/rodada`
    : 'sem chase'
  bits.push(c)
  if (n.passives?.length) bits.push(`${n.passives.length} passivas`)
  return bits.join(' · ')
}
