# A2 — Referência cruzada sintética
Executado em Python NumPy 2.3.5. Não é teste do motor ValidaMétodo.
Dados P x A x R: [[[5,7],[9,11]],[[10,12],[8,10]],[[9,11],[13,15]]].
SQ P,A,PA,e = 32,12,24,12; GL=2,1,2,6; QM=16,12,12,2.
Componentes P,A,PA,e=1,0,5,2. R&R=sqrt(7). Total=8.
Código reproduzível:
```python
import numpy as np
y=np.array([[[5,7],[9,11]],[[10,12],[8,10]],[[9,11],[13,15]]],dtype=float)
m=y.mean(); p=y.mean((1,2)); a=y.mean((0,2)); c=y.mean(2)
ss=np.array([4*((p-m)**2).sum(),6*((a-m)**2).sum(),2*((c-p[:,None]-a[None,:]+m)**2).sum(),((y-c[:,:,None])**2).sum()])
ms=ss/[2,1,2,6]
v=np.array([(ms[0]-ms[2])/4,(ms[1]-ms[2])/6,(ms[2]-ms[3])/2,ms[3]])
print(ss,ms,v)
```
Critério proposto para fixture determinística: erro absoluto <=1e-10 em unidades originais para SQ, QM e componentes; não generalizar para REML. Zero na fronteira não prova equivalência. Comparação com motor e segunda referência independente pendentes.
