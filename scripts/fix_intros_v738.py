# -*- coding: utf-8 -*-
# v7.38-MINIMAL — intros dos 5 Mains: CN -> PT-BR (o simulador renderiza intro cru)
import json

PT = {
    "Mestre do Vento": "Protagonista muito flexível: os clones atacam e defendem ao mesmo tempo, mas caem rápido contra foco de dano (Zabuza, Lâmina da Noite). A Dança Curativa tem cura alta e vira lutas perdidas; a Dança de Inspiração é o místico mais usado e combina com tudo. Ponto fraco: a 1ª rodada — proteja-se do burst de abertura.",
    "Mestre do Raio": "Mestre da saída de dano: sozinho já carrega a luta. O ataque normal Relâmpago ganha crítico e a Espada Assassina Elétrica varre clones. Todos os místicos são ofensivos e as passivas puxam o jogo individual (há opção de sinergia com portadores de lâmina). Dano altíssimo, vida baixa — posicione com cuidado.",
    "Mestre da Água": "Especialista em cura, controle e veneno, com sobrevivência alta. O chase de controle é dos melhores do jogo e a cura sustenta o time inteiro — a médica mais confiável. Tem dano próprio (Corte de Adaga, Chicote de Água) e o clone de água protege e trata o fundo do esquadrão.",
    "Mestre do Fogo": "O rei do controle: místico que imobiliza e ataque normal que aplica sono. A passiva Secreta Carmesim reduz a recarga do próprio místico (jutsu quase todo round), Inflamável deixa a ignição imbatível e o Espelho Reverso pune o combo inimigo. Completo, porém frágil — proteja-o.",
    "Mestre da Terra": "A muralha da conta: aguenta o foco na frente e a Super Armadura (imunidade a derrubada) é utilidade constante. O ataque normal aplica escudo e limpa estados negativos do time. Tem burst real com o místico de alívio de peso (ataques normais em área). Sobrevivência máxima com potencial ofensivo nas condições certas.",
}

path = "src/data/leaders.json"
data = json.load(open(path, encoding="utf-8"))
arr = data if isinstance(data, list) else data.get("leaders", [])
changed = 0
for x in arr:
    name = x.get("namePt", "")
    if name in PT:
        x["intro"] = PT[name]
        changed += 1
json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"intros traduzidas: {changed}/5")
