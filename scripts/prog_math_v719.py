# v7.19-PROGRESSAO — a LÓGICA MATEMÁTICA da progressão entra no Intel.
# Fontes verificadas (pesquisa web set/2026):
#   · gamersky 2018: eixos do ninja (等级/觉醒/升星/修行/羁绊 — estrelas e treino "加战多")
#   · gouhuo.qq (oficial): 升阶 do Main — prioridade ATK→DEF→HP→iniciativa→RES, materiais do exame
#   · 17173: títulos (下忍/中忍/上忍) exigem CP + nº de ninjas, certificados do 集训
#   · 9game: 图鉴/coleção = bônus de esquadrão inteiro; 时装 = bônus pequeno
#   · tgbus: 5 conjuntos de acessórios (Fogo/Nota/Chakra/Sakura/Kamaitachi), 4-6 peças
#   · taptap 2021: 绘卷 por facção → atributos + perfuração (def/res)
#   · baidu jingyan: a tela de coleção EXIBE o número exato do bônus (print captura!)
#   · vídeo ferus9908 (JDaah8R5QPo): pilares CP (já no cpPath)
import json

p = "src/data/intel.json"
d = json.load(open(p, encoding="utf-8"))
prog = d["progressao"]

prog["growthAxes"] = [
    {"axis": "Nível da carta", "detail": "A carta sobe de nível junto com a conta e cresce por nível — ESTA é a curva que os prints de progressão calibram (status em 2 níveis = fórmula)."},
    {"axis": "Despertar (觉醒)", "detail": "Material de despertar sobe atributos em degraus fixos por estágio — degrau é fácil de ler em print."},
    {"axis": "Estrelas (升星)", "detail": "Teto de 5★ por carta; guias CN marcam como fonte ALTA de CP (加战多). Fragmentos de carta pagam."},
    {"axis": "Treino (修行)", "detail": "Outro eixo marcado como ALTO rendimento de CP pelos guias CN — cresce status sem mudar o kit."},
    {"axis": "Laços & coleção (羁绊/图鉴)", "detail": "Coletar cartas ativa bônus para o ESQUADRÃO INTEIRO — e a tela de coleção EXIBE o número exato do bônus: print aqui vale ouro."}
]

prog["accountBonus"] = [
    {"sys": "Equipamento + Ascensão (升阶)", "detail": "Prioridade OFICIAL de atributos: ATAQUE → DEFESA → VIDA → INICIATIVA → RESISTÊNCIA. Materiais (pergaminhos) vêm do Exame Ninja — liga a rotina de masmorra ao ganho de status."},
    {"sys": "Acessórios & conjuntos (饰品)", "detail": "5 conjuntos (Fogo/Nota/Chakra/Sakura/Kamaitachi), 4-6 peças cada; ativar o CONJUNTO vale mais que o item solto."},
    {"sys": "Magatama (勾玉)", "detail": "Pedras de atributo compradas com cobre/loja — soma direta nos 5 atributos."},
    {"sys": "Talismãs", "detail": "Regra de bolso da comunidade: tudo até Lv12 antes de qualquer reroll (repetido no caminho de CP acima)."},
    {"sys": "Guilda", "detail": "Missões diárias → pontos → atributos GLOBAIS diretos; fonte constante e barata."},
    {"sys": "Dormitório & bestas", "detail": "Longo prazo: chaves → chefes → materiais de craft; bestas com compra semanal da loja da Arena."},
    {"sys": "Títulos (下忍→中忍→上忍)", "detail": "Exigem CP + nº de ninjas (certificados do 集训) — bônus passivo de conta."},
    {"sys": "Pergaminho por facção (绘卷)", "detail": "Coletar facções inteiras → atributos + estatísticas novas (perfuração de def/res)."}
]

prog["invariance"] = ("A LÓGICA MATEMÁTICA que importa: TODOS esses sistemas somam na CONTA INTEIRA — multiplicam "
                      "todas as comps NA MESMA PROPORÇÃO, e multiplicação igual não muda a ORDEM. Por isso o ranking "
                      "do DOMINUS é válido SEM saber esses números: quem vence na régua continua vencendo com qualquer "
                      "poder de conta. O que eles mudam é só o tamanho absoluto (60% ou 95% do Gato) — e isso os prints calibram.")

prog["printCalibration"] = ("O que cada print de PROGRESSÃO ensina ao motor (2 pontos por curva = fórmula aprendida, "
                            "zero entrada manual): ① status de um mesmo ninja em 2 níveis → curva por nível; "
                            "② HP do chefe em 2 níveis de masmorra → curva da régua; ③ tela de coleção/guilda com números "
                            "→ bônus de conta exato; ④ tela de atributo com crit/iniciativa → calibração de PvP.")

json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("intel.json progressao atualizado:",
      "growthAxes", len(prog["growthAxes"]),
      "· accountBonus", len(prog["accountBonus"]))
