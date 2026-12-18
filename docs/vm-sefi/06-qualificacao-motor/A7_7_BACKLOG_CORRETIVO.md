# A7.7 — Backlog corretivo V0.1
Fontes: A7_1_ANOVA_CONFRONTO, A7_2_4_PRECISAO, A7_5_6_METROLOGIA. Baseline PR27 28fc07151722a7e91a4b095e73a8eb6d6e4f0969; PR38 documental. 23 achados (4+7+12), não 23 defeitos confirmados. Todos abertos para teste ou decisão.
| Pacote | IDs | Prioridade | Aceite proposto |
|---|---|---|---|
| C01 integridade | INC01, INC06, INC07 | P0 | NaN, orçamento vazio, ausência de referência e pares incompatíveis não geram aprovação; identidade reconciliada |
| C02 ANOVA | A7.1-01,02,03,04, RR01 | P0/P1 | fixture A2 SQ/GL/QM/F/p por modelo; ausência de replicação e células ausentes bloqueadas quando não suportadas; estimativas brutas preservadas |
| C03 precisão | RR02,03,04,05,06,07 | P0 | referências cruzada/aninhada/REML; sem pooling automático; residual composto; 25% contribuição = 50% variação; roteamento explícito; Mandel desigual não produz conclusão inválida |
| C04 incerteza | INC02,03,04,05 | P0 | matriz PSD; GL e cobertura justificados; média correlacionada distinta de resultado individual; orçamento rastreável |
| C05 desempenho | DES01,02,03,05 | P0 | ausência de referência não vira zero; p diagnóstico; TOST degenerado coerente ou não avaliável; regressão com premissas; localizar robustez |
| C06 decisão | DES04 | P0 qualificação | LSL 3, U .2: 2.79 rejeita, 2.8 indeterminado, 3.19 indeterminado, 3.2 aceita; testar também bilateral e precisão numérica |
Dependências: C01 antes de integração; C02 e C04 em paralelo; C03 após contratos C02; C05 após C01; C06 após C04. PE05 e PE08 em frente separada, reconciliar contratos antes de integrar. Não derivar implementação de main sem conferir baseline: branch de correções deve partir do SHA aprovado para trabalho, preservando PR27 e PR38. Sem merge.
Critérios transversais: fixture independente versionada, tolerância por estimando aprovada antes do teste, casos negativos, teste unitário e integração UI/exportação, CI e evidência SHA. Não confundir teste verde com aprovação científica. Rastrear AN-05 D05/C13 e critérios oficiais G3/G4; nenhuma baixa automática. Robustez e aplicabilidade normativa pendentes.
Correção documental: referência A7_5_6 deve ser recalculada antes de congelar fixtures; números registrados não são oracle aprovado. Nenhuma execução TS nesta entrega.