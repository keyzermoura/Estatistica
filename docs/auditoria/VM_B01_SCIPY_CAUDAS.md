# VM-B01 — Caudas das distribuições
Referência executada em Python/SciPy 1.17.0 em 12/12/2026, independente do motor. Reprodução:
```python
from scipy import stats
for p in [.001,.999]:
    print(p,stats.norm.ppf(p),stats.t.ppf(p,7),stats.chi2.ppf(p,5),stats.f.ppf(p,3,12))
``
Oito testes adicionais, tolerância absoluta preliminar 5e-7, mantida do lote anterior. CI anterior 48999095637 success. Nova CI pendente. Não extrapolar para probabilidades mais extremas ou outros graus de liberdade.
