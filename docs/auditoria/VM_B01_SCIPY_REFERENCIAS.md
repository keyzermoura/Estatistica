# VM-B01 — Distribuições: referência independente
SciPy 1.17.0 executado externamente ao motor TypeScript. Reprodução:
```python
from scipy import stats
for d,x in [(stats.norm(),1.2),(stats.t(7),2),(stats.chi2(5),9),(stats.f(3,12),4)]:
    print(d.cdf(x),d.ppf(.975))
```
Resultados registrados nos testes B01-08 a 15. Tolerância absoluta inicial 5e-7 (toBeCloseTo 6), proposta de comparação numérica para pontos centrais, não critério metrológico nem garantia para caudas. CI anterior 48998800871 aprovada; novos testes pendentes. Casos extremos, parâmetros inválidos, distribuições não centrais e Welch ainda pendentes.
