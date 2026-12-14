# Reexecução independente — ciclo 16
Ambiente Python, SciPy 1.17.0, execução efetiva.
```python
import scipy
from scipy.stats import chi2,f,t,norm
print(scipy.__version__)
print((40/chi2.ppf(.975,10))**.5,(40/chi2.ppf(.025,10))**.5)
print([100*(r/(1+r))**.5 for r in [.25/f.ppf(.975,10,12),.25/f.ppf(.025,10,12)]])
print(f.cdf(4,3,12),f.ppf(.975,3,12))
print([(p,norm.ppf(p),t.ppf(p,7),chi2.ppf(p,5),f.ppf(p,3,12)) for p in [.001,.999]])
```
Saída:
1.17.0
1.397434088326849 3.5098670948267117
26.266530076465074 68.92972813789741
0.9654096428443533 4.474184809637748
0.001 -3.090232306167813 -4.785289628638334 0.2102126026292192 0.007793232230801916
0.999 3.090232306167813 4.785289628638333 20.515005652432873 10.80420437772044
14 valores concordantes. Não comprova cobertura estatística. CI engenharia 49022583362 e 49022583399 success (status consultado); NC008 não encerrada.