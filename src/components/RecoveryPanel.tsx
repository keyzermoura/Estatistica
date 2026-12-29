import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { exportStoredSnapshot, importDatabase } from '../lib/db';
import { downloadBytes } from '../lib/utils';
import { Button } from './ui';

type CopyKind = 'current' | 'migration' | 'import';
const copies: { kind: CopyKind; label: string }[] = [
  { kind: 'current', label: 'Baixar cópia local gravada' },
  { kind: 'migration', label: 'Baixar backup anterior à migração' },
  { kind: 'import', label: 'Baixar backup anterior à importação' },
];
const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);

export function RecoveryPanel({ onRestored }: { onRestored: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState('');

  const download = async (kind: CopyKind) => {
    setBusy(true);
    setStatus('');
    setFailure('');
    try {
      const bytes = await exportStoredSnapshot(kind);
      if (bytes === undefined) {
        setStatus('Nenhuma cópia disponível neste navegador.');
        return;
      }
      let hash = 'SHA-256 indisponível';
      if (globalThis.crypto?.subtle) {
        try {
          const result = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer);
          hash = 'SHA-256: ' + Array.from(new Uint8Array(result), b => b.toString(16).padStart(2, '0')).join('');
        } catch { /* A falha do hash não deve impedir o resgate dos bytes. */ }
      }
      downloadBytes(bytes, 'validametodo-recovery-' + kind + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite', 'application/x-sqlite3');
      setStatus('Download iniciado: ' + bytes.byteLength + ' bytes. ' + hash + (bytes.byteLength === 0 ? ' Cópia vazia: não é um backup válido.' : ' A integridade do SQLite não foi verificada.'));
    } catch (error) {
      setFailure('Falha ao baixar a cópia: ' + errorText(error));
    } finally { setBusy(false); }
  };

  const clear = () => {
    setFile(null);
    setConfirmed(false);
    setFailure('');
    if (input.current) input.current.value = '';
  };

  const restore = async () => {
    if (!file || !confirmed || busy) return;
    setBusy(true);
    setFailure('');
    setStatus('');
    try {
      await importDatabase(new Uint8Array(await file.arrayBuffer()));
    } catch (error) {
      setFailure('Falha na restauração: ' + errorText(error));
      setConfirmed(false);
      setBusy(false);
      return;
    }
    onRestored();
  };

  return (
    <section aria-label="Recuperação de dados locais" className="space-y-3 rounded-xl border border-ink-200 bg-white p-4 text-ink-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100">
      <h3 className="font-semibold">Recuperação de dados locais</h3>
      <p className="text-xs text-ink-600 dark:text-ink-300">
        Baixe as cópias disponíveis antes de tentar restaurar. São bytes gravados no navegador, não necessariamente bancos íntegros nem alterações ainda em memória. Guarde os arquivos em local protegido.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {copies.map(({ kind, label }) => (
          <Button key={kind} variant="outline" size="sm" className="h-auto min-h-9 justify-start whitespace-normal py-2 text-left" disabled={busy} onClick={() => void download(kind)}>
            <Download className="h-4 w-4 shrink-0" />{label}
          </Button>
        ))}
      </div>
      {status && <p role="status" className="break-all text-xs text-ink-600 dark:text-ink-300">{status}</p>}
      <div className="space-y-2 border-t border-ink-200 pt-3 dark:border-ink-700">
        <p className="text-sm font-medium">Restaurar arquivo SQLite</p>
        <p className="text-xs text-ink-600 dark:text-ink-300">A restauração substitui o banco local após validação estrutural. Feche outras abas do ValidaMétodo antes de continuar.</p>
        <input ref={input} type="file" aria-label="Arquivo SQLite para restauração" accept=".sqlite,.db,application/x-sqlite3,application/octet-stream" className="hidden" disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); setConfirmed(false); setFailure(''); }} />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" /> Selecionar arquivo
        </Button>
        {file && <>
          <p className="break-all text-xs">{file.name} · {file.size} bytes</p>
          <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" />
            <span>Confirmo a substituição dos dados locais e entendo que devo guardar os backups anteriores.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" size="sm" disabled={!confirmed || busy} loading={busy} onClick={() => void restore()}>Restaurar arquivo selecionado</Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={clear}>Cancelar restauração</Button>
          </div>
        </>}
        {failure && <p role="alert" className="break-words text-xs text-rose-700 dark:text-rose-300">{failure}</p>}
      </div>
    </section>
  );
}
