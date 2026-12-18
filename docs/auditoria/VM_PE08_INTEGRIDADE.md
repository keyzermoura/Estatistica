# PE-08 · Reconciliação física · 17/12/2026

Base #28 a7a82a4. Integração seletiva do comparador e testes de #29 30bf940, preservando o balanço de IDs, histórico de consumo e justificativas do #28. Sem merge dos PRs.

- A gravação em lote registra balanço, desvios por índice de linha (base zero), versão e hash do desenho por serialização estável. Reserva sem valor não comprova consumo. A reordenação isolada fica registrada.
- A verificação antes de congelar usa o contrato de identificação da coleta. Um nome real pode representar o mesmo operador em todas as linhas. Vínculo incompatível, corpo divergente, falta, extra, duplicata, reuso ou resultado pendente ou inválido impedem o congelamento. A justificativa não concede aceite automático.
- A análise gravada inclui o contexto físico e a impressão digital do desenho. O painel distingue cobertura dos IDs e fatores observados. Planos expandidos e incompletos continuam descritivos.
- Permanecem pendentes o fluxo formal de aprovação de desvios, invalidação de resultados históricos e comparação integrada com PE-05. Sem alteração de estimadores, parecer científico ou aceite G3/G4.

Windows, dados fictícios. npm test passou em 504/504. npm run test:e2e -- pe-planning.spec.ts pe-import.spec.ts --workers=1 passou em 5/5 no Chromium, incluindo oito medições com nome consistente, substituição de corpo e dois planos de 144 execuções com uma medição. npm run build passou com aviso de tamanho.
