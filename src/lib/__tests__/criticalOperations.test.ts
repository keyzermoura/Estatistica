import { describe, expect, it, vi } from 'vitest';
import { CriticalOperations } from '../criticalOperations';

function setup() {
  const flush = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const status = vi.fn(() => 'saved');
  const transaction = <T>(fn: () => T): T => fn();
  const controller = new CriticalOperations({flush,status,transaction});
  const mutate = vi.fn(() => 42);
  return {controller,flush,status,mutate};
}

describe('A.2 — controlador de operações críticas', () => {
  it('A2-T01 aguarda confirmação posterior', async () => {
    const {controller,flush,mutate} = setup();
    let release!: () => void;
    flush.mockResolvedValueOnce(undefined).mockImplementationOnce(() => new Promise<void>(r => {release=r;}));
    const result = controller.execute(mutate);
    await vi.waitFor(() => expect(flush).toHaveBeenCalledTimes(2));
    expect(controller.state).toBe('running');
    release();
    expect(await result).toBe(42);
    expect(controller.state).toBe('idle');
  });
  it('A2-T02 falha prévia impede mutação', async () => {
    const {controller,flush,mutate} = setup();
    flush.mockRejectedValueOnce(new Error('quota'));
    await expect(controller.execute(mutate)).rejects.toThrow('quota');
    expect(mutate).not.toHaveBeenCalled();
    expect(controller.state).toBe('idle');
  });
  it('A2-T03 falha posterior bloqueia operação', async () => {
    const {controller,flush,mutate} = setup();
    flush.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('quota'));
    await expect(controller.execute(mutate)).rejects.toThrow('persistência pendente');
    expect(controller.state).toBe('pending');
    await expect(controller.execute(mutate)).rejects.toThrow('pendente');
    expect(mutate).toHaveBeenCalledTimes(1);
  });
  it('A2-T04 recuperação não repete mutação', async () => {
    const {controller,flush,mutate} = setup();
    flush.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('quota'));
    await expect(controller.execute(mutate)).rejects.toThrow();
    flush.mockRejectedValueOnce(new Error('quota'));
    await expect(controller.recover()).rejects.toThrow();
    expect(controller.state).toBe('pending');
    await controller.recover();
    expect(controller.state).toBe('idle');
    expect(mutate).toHaveBeenCalledTimes(1);
  });
  it('A2-T05 modo memória não confirma', async () => {
    const {controller,status,mutate} = setup();
    status.mockReturnValue('memory_only');
    await expect(controller.execute(mutate)).rejects.toThrow('não confirmada');
    expect(mutate).not.toHaveBeenCalled();
  });
  it('A2-T06 concorrência local rejeitada', async () => {
    const {controller,mutate} = setup();
    const first = controller.execute(mutate);
    await expect(controller.execute(mutate)).rejects.toThrow('em curso');
    await first;
    expect(mutate).toHaveBeenCalledTimes(1);
  });
  it('A2-T07 falha transacional não inicia flush posterior', async () => {
    const {controller,flush} = setup();
    await expect(controller.execute(() => {throw new Error('rollback');})).rejects.toThrow('rollback');
    expect(flush).toHaveBeenCalledTimes(1);
    expect(controller.state).toBe('idle');
  });
});

describe('A2 — exportação confirmada', () => {
  it('A2-EXP-01 rejeita leitura durante pendência', async () => {
    const {controller,flush,mutate}=setup();
    flush.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('quota'));
    await expect(controller.execute(mutate)).rejects.toThrow();
    const read=vi.fn(()=>42);
    await expect(controller.readConfirmed(read)).rejects.toThrow('Exportação bloqueada');
    expect(read).not.toHaveBeenCalled();
    expect(controller.state).toBe('pending');
  });
  it('A2-EXP-02 falha de confirmação impede exportação', async () => {
    const {controller,flush}=setup();
    flush.mockRejectedValueOnce(new Error('quota'));
    const read=vi.fn(()=>42);
    await expect(controller.readConfirmed(read)).rejects.toThrow('quota');
    expect(read).not.toHaveBeenCalled();
    expect(controller.state).toBe('idle');
  });
  it('A2-EXP-03 mantém exclusividade durante leitura assíncrona', async () => {
    const {controller,mutate}=setup();
    let release!: (value:number)=>void;
    const reading=controller.readConfirmed(()=>new Promise<number>(r=>{release=r;}));
    await vi.waitFor(()=>expect(release).toBeDefined());
    await expect(controller.execute(mutate)).rejects.toThrow('pendente');
    release(42);
    expect(await reading).toBe(42);
    expect(controller.state).toBe('idle');
  });
  it('A2-EXP-04 modo memória não emite exportação confirmada', async () => {
    const {controller,status}=setup();
    status.mockReturnValue('memory_only');
    const read=vi.fn(()=>42);
    await expect(controller.readConfirmed(read)).rejects.toThrow('Persistência não confirmada');
    expect(read).not.toHaveBeenCalled();
  });
});
