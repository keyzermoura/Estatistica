# VM-B02 — auditoria inicial de modelos fatoriais
NC-B02-001 P0 proposta: anovaTwoWay calcula SQ com n mínimo e médias marginais não ponderadas conforme desenho balanceado mesmo em células desbalanceadas/ausentes; retorna F e p aproximados. Não usar para decisão até auditar chamadores e definir encaminhamento a modelo apropriado. NC-B02-002: F com denominador residual corresponde a efeitos fixos; componentes por momentos pressupõem fatores aleatórios; separar estimandos e denominadores conforme delineamento declarado. Não alterar critérios científicos aprovados sem revisão.
Casos B02-01/02: médias de células 1,3,5,11, média geral 5, marginais A 2,8 e B 3,7; SQ A=72 B=32 AB=8 E=8; gl 1,1,1,4; QM E=2. Componentes aleatórios por EMS: 16,6,3,2, total 27. B02-03: QM entre 13,5, QM erro 1, n=3, componente 12,5/3. B02-04: Welch com variâncias e tamanhos iguais reduz a F=13,5 e gl=4. Testes adicionados, CI pendente. Não constitui aprovação de modelo aleatório ou desbalanceado. CI anterior de caudas ainda em andamento na consulta inicial.

## NC-B02-003 — graus de liberdade residuais
CI 48999563911: 371 aprovados, 2 falhas. Fórmula anterior N-a*b*n produz zero em desenho balanceado. Correção N-número de células observadas; para desenho completo balanceado equivale a ab(n-1). B02-01/02 mantidos sem alterar referências. Nova CI pendente. NC001/002 continuam abertas; correção de gl não valida inferência desbalanceada.

## Proteção NC-B02-001
CI 48999710187 success para correção NC003. Bloqueio explícito na função balanceada para replicação desigual ou células ausentes; sem redirecionamento automático para REML, pois modelo e estimando dependem do protocolo. B02-05/06/07 adicionados. CI e auditoria de chamadores pendentes; NC001 não encerrada. NC002 permanece aberta.
