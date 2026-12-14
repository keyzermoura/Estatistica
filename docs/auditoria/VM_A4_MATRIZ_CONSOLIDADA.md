# VM-A4 — matriz consolidada de qualificação
Data: 2026-12-14. Gate não aprovado.
| Requisito | Evidência | Estado |
|---|---|---|
| Substituição atômica | 662c557; CI 49339188048 | testes aprovados |
| Identidade SQLite | 6a4e8e4; CI 49339585795 | testes aprovados |
| Manifesto SHA-256 | 8f07400; CI 49339807532 | testes aprovados |
| Arquivo ZIP | 37aa2db; CI 49341515433 | testes aprovados |
| Serviço integrado | eea2fb5; CI 49343132813 | build/testes existentes aprovados |
| Interface e cancelamento | ecc3b40; Chromium 49343911243 | aprovado |
| Adulteração, quota e esquema | 7a243ba; Chromium 49345779897 | aprovado |
| Limite de expansão | de08a35; CI 49348498682 | aprovado |
| Encerramento de aba | 7daed10; CI 49373701908 e Chromium 49373701927 | em execução na consulta |
## Resíduos
- Crash real durante transação IndexedDB não qualificado.
- Entradas ZIP duplicadas, orçamento total de CPU/memória e autenticidade não resolvidos.
- Limites provisórios de 100 MiB e 64 KiB exigem avaliação operacional.
- Não há recuperação garantida de alterações não confirmadas.
- Revisão independente e gate formal pendentes.
Sem merge main.
