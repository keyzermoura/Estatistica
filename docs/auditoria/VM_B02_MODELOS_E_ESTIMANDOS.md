# VM-B02 — modelos e estimandos (proposta para revisão científica)
CI 48999860976 aprovada para proteção de aplicabilidade. NC001 permanece aberta no fluxo integrado.
Inspeção parcial: analysis.ts importa anovaOneWay, não anovaTwoWay; mixedAnova.ts, nested.ts e gagerr.ts possuem implementações próprias. Não se conclui ausência de outros chamadores.
Modelo cruzado balanceado completo: fixo/fixo F_A=MS_A/MS_E, F_B=MS_B/MS_E, F_AB=MS_AB/MS_E. Aleatório/aleatório F_A=MS_A/MS_AB, F_B=MS_B/MS_AB, F_AB=MS_AB/MS_E, sob hipóteses usuais independentes e variâncias positivas. Modelo misto exige declarar parametrização e hipótese; não selecionar automaticamente. Componentes por EMS não equivalem a testes de efeitos fixos. NC002 permanece aberta; nenhuma alteração de critério científico.
B02-08: 4x2x2, y=10a+2b+r, a=0..3, b,r=0..1. SQ A=2000, B=16, AB=0, E=4, total=2020; GL 3,1,3,8,15. Referência analítica, CI pendente.
