# Pacote A — especificação inicial V0.1
Proposta técnica, não qualificada. Referências candidatas: ISO/IEC 17025 (7.2, 7.6, 7.11), ISO 5725, ISO 21748, JCGM 100, DOQ-CGCRE-008 (escopo químico; adaptação justificada). Edições e aplicabilidade ainda a confirmar.
## Seleção de modelo
- Quantitativo não destrutivo: desenho cruzado apenas se a unidade e o mensurando forem estáveis sob repetição. Registrar posição, analista, dia, ordem e unidade.
- Destrutivo: unidades independentes, aleatorização por lote/bloco; não reutilizar unidade. Variabilidade do material pode ficar confundida com erro de medição.
- Atributo: referência independente, concordância observada, kappa quando adequado, falsas aceitações/rejeições e intervalos de confiança.
## Modelos candidatos
Cruzado: Y_ijkl = mu + P_i + A_j + D_k + PA_ij + PD_ik + AD_jk + PAD_ijk + e_ijkl. Termos dependem do desenho e do objetivo. Com uma observação por célula, interação de ordem superior e resíduo não se separam.
Destrutivo: Y_ijk = mu + A_i + D_j + AD_ij + e_ijk; incluir lote como bloco ou efeito conforme amostragem. Resíduo inclui heterogeneidade não separável. Não denominar repetibilidade instrumental.
Misto: y=X beta+Z b+e, V=ZGZ'+R. Avaliar posto de X, estrutura de covariância, identificabilidade, convergência e soluções de fronteira. REML candidato; quadrados médios esperados apenas para desenhos compatíveis.
Não eliminar componentes apenas por p>0,05. Definir estimando e população de generalização antes da coleta.
## Critérios
CV não equivale a 6s/T; T apenas para limites bilaterais. Para unilateral usar incerteza-alvo ou margem justificada. Não inferir equivalência por ausência de significância. Critérios prévios, unidades e justificativa versionados.
## Plano de trabalho
A01 referências; A02 classificação; A03 aplicabilidade; A04 cruzado; A05 aninhado; A06 misto; A07 identificabilidade; A08 dimensionamento; A09 critérios; A10 auditoria do motor; A11 testes independentes; A12 revisão da seção de desempenho do MET. Todos iniciados como escopo, não concluídos.
