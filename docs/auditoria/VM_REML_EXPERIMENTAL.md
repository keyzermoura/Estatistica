# PE-06/09 · Ensaio computacional REML v1

**Experimental.** Apenas testes importam o módulo. Nenhuma ligação a coleta, laudo, aprovação ou decisão normativa. Sem aceite G3/G4. As variâncias usam unidades quadráticas fictícias.

## Modelo candidato

Uma média fixa por célula observada de analista × dia × lote. Intercepto aleatório independente por peça identificada globalmente no cruzado, ou por origem dentro de analista e lote no aninhado. Cada corpo destrutivo aparece uma vez. O erro independente homogêneo pode incluir heterogeneidade entre corpos. Pressupõem-se componentes gaussianos independentes. Não há estimação de efeitos aleatórios de analista, dia ou lote. Uma estrutura com os mesmos identificadores de origem física sob analistas diferentes exigiria rever o modelo aninhado.

Entrada de 1 a 160 observações numéricas já reconciliadas, limite computacional local de teste para matrizes densas. Ausências são omissões explícitas, sem imputação. Não se infere o mecanismo de ausência. O chamador deve garantir identidade, desenho e adequação da população.

## Procedimento

Após verificar o posto projetado 2, formar contrastes ortonormais de Helmert K por célula, resposta u = K'y e matriz A = K'ZZ'K. Para h entre zero e um, B = (1−h)I + hA. Por Cholesky obter a escala s = u'B⁻¹u / d, com d contrastes, e minimizar log det(B) + d log(s). As variâncias de grupo e residual são hs e (1−h)s. A normalização de u é revertida no final.

Usar grade logística, refinamento por seção áurea até largura 1e−10, no máximo 80 iterações por intervalo por padrão. Comparar fronteiras admissíveis. Não regularizar silenciosamente covariâncias singulares. Não emitir componentes para posto insuficiente, contrastes nulos, instabilidade detectada ou esgotamento do refinamento. Otimização numérica sem garantia universal de mínimo global. A fronteira residual zero só é admitida se a covariância restrita for definida positiva. O posto, a convergência e a concordância em dados sintéticos não demonstram adequação científica.

## Reprodução

1. Executar `python3 scripts/vm_reml_reference.py` com NumPy e SciPy. Ambiente de referência NumPy 2.3.5 e SciPy 1.17.0. O script usa QR completo, decomposição espectral e otimização limitada do SciPy, sem importar o motor. A opção explícita `--write` regenera a referência e exige revisão de diferenças antes de substituir a versão de comparação.
2. Executar `npx vitest run src/stats/__tests__/experimental-reml.test.ts`. Vitest confronta o módulo com o JSON congelado. O Python é uma verificação local separada. Exigir GL e fronteira idênticos e diferença absoluta de cada variância até 1e−6 + 1e−5 × |referência|. Tolerância computacional provisória para os dados sintéticos desta versão, não critério metrológico. Não alterar após observar divergências sem nova versão e justificativa.
3. Examinar separadamente desenhos balanceados, perdas, dias, duas fronteiras e cenários com dimensões de X/N (144 registros sintéticos cada). Os testes negativos verificam identidades, singularidade, limite e não convergência. Comparar também mudanças de escala, ordem e nível por célula.

## Pendências

Revisão independente das premissas e das tolerâncias, simulação de viés e cobertura, comparação com implementação estatística externa de uso geral, intervalos inclusive em fronteiras, influência de perdas, incerteza e qualificação por perfil. Não transferir o ajuste experimental para produção por aprovação dos testes.
