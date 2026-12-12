# VM-B02 — intervalos de confiança
CI anterior 49022158047 success. Referência executada neste ciclo em Python SciPy 1.17.0:
```python
from scipy.stats import chi2,f
print((40/chi2.ppf(.975,10))**.5,(40/chi2.ppf(.025,10))**.5)
print([100*(r/(1+r))**.5 for r in [.25/f.ppf(.975,10,12),.25/f.ppf(.025,10,12)]])
```
Saída: 1.397434088326849, 3.5098670948267117; 26.266530076465074, 68.92972813789741. B02-23/24 tolerância absoluta 5e-7; B02-25 domínio inválido. CI pendente. Comparação computacional não demonstra cobertura em componentes correlacionados, truncados ou estimados. Referências anteriores B01 precisam de reexecução rastreável independente; não inferir execução a partir da documentação.
