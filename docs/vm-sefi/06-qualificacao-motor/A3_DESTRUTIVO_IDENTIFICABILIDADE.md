# A3 — Referência destrutiva independente
Dados sintéticos; Python NumPy 2.3.5 e SciPy. Executado fora do motor. A x D x unidade, 27 unidades únicas, três por célula.
```python
import numpy as np
from scipy.stats import chi2
y=np.array([[[8,10,12],[10,12,14],[12,14,16]],[[10,12,14],[14,16,18],[12,14,16]],[[12,14,16],[14,16,18],[16,18,20]]],float)
m=y.mean(); a=y.mean((1,2)); d=y.mean((0,2)); c=y.mean(2)
ss=np.array([9*((a-m)**2).sum(),9*((d-m)**2).sum(),3*((c-a[:,None]-d[None,:]+m)**2).sum(),((y-c[:,:,None])**2).sum()])
ms=ss/[2,2,4,18]
v=[(ms[0]-ms[2])/9,(ms[1]-ms[2])/9,(ms[2]-ms[3])/3,ms[3]]
print(ss,ms,v,18*ms[3]/chi2.ppf([.975,.025],18))
print(np.linalg.matrix_rank(np.column_stack([np.eye(27).ravel(),np.eye(27).ravel()])))
```
Resultados executados: SQ=72,56,16,72; GL=2,2,4,18; QM=36,28,4,4; componentes A=3.5555555556,D=2.6666666667,AD=0,residual=4. IC95% residual [2.28380181,8.74768803], condicionado à normalidade iid residual e modelo correto. Variância intermediária composta=10.2222222222; não é variância exclusiva do instrumento. Matrizes de covariância material individual e erro ambas I: posto 1, dois parâmetros não identificáveis. T-A3 referência parcial; teste do produto pendente.
## Requisitos
Unidade física única; lote cruzado com condições quando viável; registrar origem e segmento. Homogeneidade presumida não prova separação. Para separar fontes, obter informação independente, por exemplo estudo metrológico representativo ou desenho com subunidades e modelo justificado; não assumir subunidades idênticas.
REML: verificar posto, estrutura de covariância, convergência, fronteiras e intervalos apropriados; não aplicar IC qui-quadrado residual a componentes REML. T-A5 pendente. T-A2/T-A4/T-A6 pendentes. G3/G4 não aprovados.
