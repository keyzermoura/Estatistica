# A4 — Referência REML executada
Python statsmodels 0.14.6, NumPy 2.3.5. Dados sintéticos, analista fixo, intercepto aleatório por peça, resíduo iid. Não é R&R completo nem teste do produto.
```python
import numpy as np,pandas as pd,statsmodels.formula.api as smf
rng=np.random.default_rng(42)
rows=[(p,a,10+p*.7+a*.3+rng.normal(0,.4)) for p in range(12) for a in range(4) for r in range(3) if (p+a+r)%7!=0]
d=pd.DataFrame(rows,columns=['peca','analista','y'])
m=smf.mixedlm('y ~ C(analista)',d,groups=d.peca).fit(reml=True)
print(len(d),m.converged,m.cov_re,m.scale,m.fe_params,m.llf)
X=np.column_stack([np.ones(8),np.repeat([0,1],4),np.repeat([0,1],4)])
print(np.linalg.matrix_rank(X))
```
144 observações planejadas, 125 usadas, 19 omitidas deterministicamente. Convergência True. Variância peça 6.255936788313837; residual 0.09898746431624388; intercepto 13.836657675852681; contrastes analista 0.3031639543241781, 0.6733581158541548, 0.8090719910468963; log-verossimilhança restrita -74.311639231772. Posto X=2 para 3 colunas (intercepto, lote e analista coincidentes), logo contrastes separados não estimáveis. T-A4 referência de posto; T-A5 referência parcial REML. Dados de peça construídos deterministicamente, não usar para avaliar cobertura ou recuperação de parâmetros populacionais. Omissões não demonstram robustez a MNAR. Analista fixo não gera componente de variância de analista. Segunda implementação, tolerâncias de comparação, diagnósticos e teste do motor pendentes. G3/G4 não aprovados.
