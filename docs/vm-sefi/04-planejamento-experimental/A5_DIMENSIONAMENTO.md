# A5 — Dimensionamento por precisão
Proposta, não qualificada. Referência executada em SciPy 1.17.0: para resíduo normal iid e GL nu, IC95% de sigma relativo a s: sqrt(nu/chi2.ppf([.975,.025],nu)).
Resultados (nu, inferior, superior): 6,.6444,2.2021; 12,.7171,1.6507; 18,.7556,1.4788; 27,.7906,1.3611; 45,.8294,1.2595; 72,.8600,1.1949; 100,.8785,1.1607; 150,.8985,1.1275.
GL mínimos para limite superior <= (1+delta)*s: delta .50:17; .30:36; .20:69; .10:233.
Reprodução: from scipy.stats import chi2; next(n for n in range(1,10000) if (n/chi2.ppf(.025,n))**.5<=1+delta).
Destrutivo balanceado A x D com interação e n unidades por célula: GL residual=A*D*(n-1), N=A*D*n. Para A=D=3 e delta=.20, n=9, N=81, GL=72. Não implica precisão suficiente dos componentes de analista/dia, nem separação material/medição.
Cruzado P x A x D com todas interações e r repetições: GL residual=P*A*D*(r-1); unidades P se estáveis; observações P*A*D*r. Não generalizar a REML ou componentes individuais.
PE-05 proposta: enumerar desenhos viáveis, impor mínimos normativos configurados, verificar identificabilidade, calcular recursos e precisão residual, comparar alternativas Pareto por custo/tempo/unidades; não declarar aprovação. Para componentes mistos, simulação paramétrica com parâmetros plausíveis, cobertura, falhas de convergência e fronteira, análise de sensibilidade; não executada nesta etapa. PE-08 deve reconciliar plano e dados realizados antes de recalcular GL. Critérios de precisão são exemplos, não limites normativos. Teste do produto pendente; G3/G4 pendentes.
