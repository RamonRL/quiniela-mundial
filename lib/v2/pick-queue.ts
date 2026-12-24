/**
 * Autoguardado de pronósticos (cliente). Pura y con test: agrupa los cambios,
 * envía una petición a la vez, reintenta sola si falla la red y nunca deja que
 * una respuesta vieja pise un cambio más nuevo.
 */
export type Pick = { home: number; away: number; outcome: null } | { home: null; away: null; outcome: "H" | "D" | "A" };
export type PickStatus = "saving" | "saved" | "retry" | "closed";
export type SendPicks = (picks: { matchId: number; home?: number; away?: number; outcome?: string }[], last: boolean) => Promise<{ savedIds: number[] }>;

const body = (id: number, p: Pick) => (p.outcome ? { matchId: id, outcome: p.outcome } : { matchId: id, home: p.home!, away: p.away! });

export class PickQueue {
  private dirty = new Map<number, Pick>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private busy = false;
  private fails = 0;

  constructor(
    private send: SendPicks,
    private onStatus: (ids: number[], s: PickStatus) => void,
    private delay = 600,
  ) {}

  set(id: number, pick: Pick) {
    this.dirty.set(id, pick);
    this.onStatus([id], "saving");
    this.schedule(this.delay);
  }

  /** Envía ya lo que quede (al salir de la pantalla o cerrar la pestaña). */
  flush() {
    clearTimeout(this.timer);
    void this.run(true);
  }

  private schedule(ms: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(false), ms);
  }

  private async run(last: boolean) {
    // Al cerrar la pestaña no se puede esperar a la petición en curso.
    if ((this.busy && !last) || !this.dirty.size) return;
    const batch = [...this.dirty];
    this.dirty.clear();
    this.busy = true;
    let wait = this.delay;
    try {
      const { savedIds } = await this.send(batch.map(([id, p]) => body(id, p)), last);
      this.fails = 0;
      const settled = batch.map(([id]) => id).filter((id) => !this.dirty.has(id));
      const ok = settled.filter((id) => savedIds.includes(id));
      const closed = settled.filter((id) => !savedIds.includes(id));
      if (ok.length) this.onStatus(ok, "saved");
      if (closed.length) this.onStatus(closed, "closed");
    } catch {
      for (const [id, p] of batch) if (!this.dirty.has(id)) this.dirty.set(id, p);
      this.onStatus([...this.dirty.keys()], "retry");
      wait = Math.min(15_000, 1000 * 2 ** this.fails++);
    }
    this.busy = false;
    if (this.dirty.size) this.schedule(wait);
  }
}
