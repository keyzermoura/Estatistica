import { useMemo, useState } from 'react';
import { Alert, Button, Modal } from '../../../components/ui';
import { reviewSpreadsheet, type DecimalMode, type Review } from '../../../lib/importReview';
import type { ValidationBundle } from '../../../lib/types';

export type PendingFile = { fileName: string; sha256: string; buffer: ArrayBuffer };

type Props = PendingFile & {
  bundle: ValidationBundle;
  existingCount: number;
  onClose: () => void;
  onConfirm: (review: Review) => void;
};

export function ImportReviewDialog({
  bundle,
  existingCount,
  fileName,
  sha256,
  buffer,
  onClose,
  onConfirm,
}: Props) {
  const [mode, setMode] = useState<DecimalMode>('auto');
  const result = useMemo(() => {
    try {
      return reviewSpreadsheet(buffer, bundle, mode);
    } catch (e) {
      return e instanceof Error ? e.message : 'Falha ao ler o arquivo.';
    }
  }, [buffer, bundle, mode]);
  const review = typeof result === 'string' ? null : result;
  const blocked = !review || review.errors.length > 0 || !review.rows.length;
  return (
    <Modal
      open
      onClose={onClose}
      title="Conferir importação"
      size="xl"
      description="Confira o arquivo e os resultados antes de substituir a tabela em edição."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={blocked}
            onClick={() => {
              if (review && !blocked) onConfirm(review);
            }}
          >
            Aplicar à coleta
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 break-words">
            <strong>{fileName}</strong>
            {review && (
              <p>
                {review.contract} · {review.format} · {review.name} ·{' '}
                {bundle.method.unit || 'Sem unidade cadastrada'}
              </p>
            )}
            <details className="text-xs">
              <summary className="cursor-pointer py-1">SHA-256 do arquivo</summary>
              <code className="break-all">{sha256}</code>
            </details>
          </div>
          <label className="text-xs font-medium">
            Separador decimal
            <select
              aria-label="Separador decimal"
              className="mt-1 block rounded-lg border border-ink-300 bg-transparent px-3 py-2 dark:bg-ink-900"
              value={mode}
              onChange={(e) => setMode(e.target.value as DecimalMode)}
            >
              <option value="auto">Automático</option>
              <option value="comma">Vírgula (3,125)</option>
              <option value="point">Ponto (3.125)</option>
            </select>
          </label>
        </div>
        {review ? (
          <>
            <dl
              aria-live="polite"
              className="grid grid-cols-2 gap-2 rounded-xl bg-ink-50 p-3 text-center sm:grid-cols-4 dark:bg-ink-800"
            >
              {Object.entries({
                Lidas: review.total,
                Aptas: review.rows.length,
                Pendentes: review.pending,
                Rejeitadas: review.rejected,
              }).map(([label, count]) => (
                <div key={label}>
                  <dt className="text-xs">{label}</dt>
                  <dd className="text-xl font-semibold tabular-nums">{count}</dd>
                </div>
              ))}
            </dl>
            {review.balance && <section className="rounded-lg border p-3 text-sm" data-testid="pe08-preview">
              <strong>IDs no arquivo · {review.balance.matched} de {review.balance.total} previstos</strong>
              <p>Ausentes: {review.balance.missing.length} · Externos: {review.balance.extras.length} ·
                Duplicados: {review.balance.duplicates.length} · Linhas sem ID: {review.balance.unlinked.length}</p>
              <p>IDs previstos sem duplicação: {review.balance.filled} preenchidos, {review.balance.pending.length} sem resultado,
                {' '}{review.balance.rejected.length} rejeitados.</p>
              <p>A prévia inclui linhas rejeitadas. A presença do ID não comprova a execução.</p>
              <details className="break-all">
                <summary>Conferir divergências</summary>
                <p>Ausentes: {review.balance.missing.join(', ') || '—'}</p>
                <p>Externos: {review.balance.extras.join(', ') || '—'}</p>
                <p>Linhas sem ID: {review.balance.unlinked.join(', ') || '—'}</p>
                {review.balance.duplicates.map(d => <p key={d.id}>{d.id} · linhas {d.lines.join(', ')}</p>)}
              </details>
            </section>}
            {review.errors.length > 0 && (
              <Alert tone="danger" title="Importação bloqueada">
                <ul
                  tabIndex={0}
                  aria-label="Erros no arquivo"
                  className="max-h-36 list-disc overflow-auto pl-5"
                >
                  {review.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </Alert>
            )}
            {review.warnings.length > 0 && (
              <Alert tone="warning" title="Pontos para revisão">
                <ul className="max-h-32 list-disc overflow-auto pl-5">
                  {review.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </Alert>
            )}
            {review.rows.length > 0 && (
              <div className="overflow-auto">
                <table className="w-full whitespace-nowrap text-left text-xs">
                  <caption className="pb-2 text-left font-medium">
                    Prévia de até cinco linhas aptas
                  </caption>
                  <thead>
                    <tr>
                      {[
                        'Linha',
                        'Amostra',
                        'Peça ou CP',
                        'Réplica',
                        'Resultado',
                        'ID da execução',
                      ].map((h) => (
                        <th key={h} className="px-2 py-1">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {review.rows.slice(0, 5).map((row, i) => (
                      <tr key={i} className="border-t border-ink-200 dark:border-ink-700">
                        {[
                          review.lines[i],
                          row.sample,
                          row.partId || row.specimen,
                          row.replicate,
                          row.value != null
                            ? String(row.value).replace('.', ',')
                            : row.category || row.textValue,
                          row.plannedRunId || 'Sem vínculo',
                        ].map((v, j) => (
                          <td className="px-2 py-2" key={j}>
                            {v || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs">
              {review.pending > 0 && 'Linhas sem resultado ficam fora da coleta. '}Ao aplicar, as{' '}
              {existingCount} linhas atuais serão substituídas pelas linhas aptas. Use “Salvar
              dados” para gravar a coleta e a referência ao arquivo.
            </p>
          </>
        ) : (
          <Alert tone="danger" title="Erro de leitura">
            {String(result)}
          </Alert>
        )}
      </div>
    </Modal>
  );
}
