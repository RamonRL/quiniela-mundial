/**
 * Autoguardado de pronósticos (cliente). Pura y con test: agrupa los cambios,
 * reintenta sola si falla la red y garantiza que lo último que eligió la
 * persona es lo que queda en el servidor, aunque dos envíos se crucen.
 */
export type Pick = { home: number; away: number; outcome: null } | { home: null; away: null; outcome: "H" | "D" | "A" };
export type PickStatus = "saving" | "saved" | "retry" | "closed";
export type PickBody = { matchId: number; home?: number; away?: number; outcome?: string };
export type SendPicks = (picks: PickBody[]) => Promise<{ savedIds: number[] }>;

const body = (id: number, p: Pick): PickBody => (p.outcome ? { matchId: id, outcome: p.outcome } : { matchId: id, home: p.home!, away: p.away! });

export class PickQueue {
  /** Lo último elegido en cada partido: es lo único que se reenvía. */
  readonly latest = new Map<number, Pick>();
  private dirty = new Set<number>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private active = 0;
  private fails = 0;

  constructor(
    private send: SendPicks,
    private onStatus: (ids: number[], s: PickStatus) => void,
    private delay = 600,
  ) {}

  set(id: number, pick: Pick) {
    this.latest.set(id, pick);
    this.dirty.add(id);
    this.onStatus([id], "saving");
    this.schedule(this.delay);
  }

  /** Envía ya lo que quede, sin esperar a la petición en curso (al ocultar o cerrar la pestaña). */
  flush() {
    clearTimeout(this.timer);
    void this.run(true);
  }

  private schedule(ms: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(false), ms);
  }

  private async run(force: boolean) {
    if ((this.active && !force) || !this.dirty.size) return;
    const batch = [...this.dirty].map((id) => [id, this.latest.get(id)!] as const);
    this.dirty.clear();
    this.active++;
    let wait = this.delay;
    try {
      const { savedIds } = await this.send(batch.map(([id, p]) => body(id, p)));
      this.fails = 0;
      const settled = batch.filter(([id, p]) => !this.dirty.has(id) && this.latest.get(id) === p).map(([id]) => id);
      const ok = settled.filter((id) => savedIds.includes(id));
      const closed = settled.filter((id) => !savedIds.includes(id));
      // Un envío viejo que termina tras otro más nuevo pudo pisarlo: se repite el nuevo.
      const crossed = batch.filter(([id, p]) => this.latest.has(id) && this.latest.get(id) !== p && !this.dirty.has(id)).map(([id]) => id);
      for (const id of closed) this.latest.delete(id);
      for (const id of crossed) this.dirty.add(id);
      if (ok.length) this.onStatus(ok, "saved");
      if (closed.length) this.onStatus(closed, "closed");
      if (crossed.length) this.onStatus(crossed, "saving");
    } catch {
      for (const [id] of batch) if (this.latest.has(id)) this.dirty.add(id);
      if (this.dirty.size) this.onStatus([...this.dirty], "retry");
      wait = Math.min(15_000, 1000 * 2 ** this.fails++);
    }
    this.active--;
    if (this.dirty.size) this.schedule(wait);
  }
}
