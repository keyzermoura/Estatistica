# A7.5–A7.6 — Auditoria metrológica
Base PR27 SHA 28fc07151722a7e91a4b095e73a8eb6d6e4f0969. Inspeção estática e referências Python/SciPy, não execução TS.
| ID | Evidência | Ação proposta |
|---|---|---|
| INC01 | uncertainty.ts computeUncertainty filtra valores não finitos | bloquear fonte obrigatória inválida; validar orçamento vazio |
| INC02 | valida variância combinada mas não matriz PSD | validar matriz completa e identidade das fontes |
| INC03 | Math.round(effectiveDof) | documentar política e qualificar cobertura |
| INC04 | k=2 provisório quando GL A ausente | impedir aceite definitivo sem justificativa |
| INC05 | typeAFromPrecision usa s/sqrt(n), GL n-1 | distinguir resultado individual/média correlacionada e GL do estimador |
| INC06 | top-down sem pares e referência pode retornar uBias=0 | marcar não avaliável, não ausência de tendência |
| INC07 | top-down e bias.ts truncam pares ao menor tamanho | reconciliar por identidade |
| DES01 | gageBiasLinearity.ts assume uRef=0 quando ausente e usa p>=alpha como pass | distinguir referência desconhecida, teste diagnóstico e critério prático |
| DES02 | regressão OLS sobre réplicas de referência | qualificar dependência compartilhada, WLS/GLS ou erros nas variáveis quando pertinentes |
| DES03 | bias.ts tost: ramo SE zero p=0 se média zero, senão 1, mas equivalent por margem | explicitar caso degenerado, coerência p/veredito; testar |
| DES04 | conformity.ts suporta unilateral e banda de guarda | preservar, testar fronteiras, separar decisão produto/método |
| DES05 | robustness.ts não localizado no caminho tentado | localizar implementação real antes de concluir ausência |
## Referências calculadas
Python numpy/scipy: u=[.02,.01,.005], GL=[9,infinito,infinito]; uc=.0229128784747792, nu=15.50390625, t(.975,nu)=2.1254316312320354, U=.048699756672871346. t(.975,16)=2.1199052992212546. Comparar política do motor.
R=[[1,.9,.9],[.9,1,-.9],[.9,-.9,1]]: autovalores [-.8,1.9,1.9], c=(1,1,1) produz c'Rc=4.8 positivo apesar de R inválida. Deve rejeitar.
TOST ilustrativo n=10, média diferenças .03, s=.1, margem .1, alpha=.05: semi-amplitude IC90=.05796812075504561, IC=[-.027968120755,.087968120755], equivalência sob premissas iid e margem prévia. Teste do motor pendente.
Unilateral ilustrativo LSL=3 N, U=.2 N, w=U: aceitar x>=3.2, rejeitar x<2.8, demais indeterminados sob regra ternária do código. Não é regra normativa automática.
Prioridade P0 para integridade, PSD, GL, mensurando, pares, referência e vereditos. Revisar dupla contagem via mapa de fontes. Referências normativas e robustez ainda pendentes. Nenhuma alteração de motor, main ou MET original. G3/G4 pendentes.