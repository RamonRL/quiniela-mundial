import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PickQueue, type Pick, type PickStatus, type SendPicks } from "../pick-queue";

const score = (home: number, away: number): Pick => ({ home, away, outcome: null });

describe("PickQueue", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function setup(send: SendPicks) {
    const status: Record<number, PickStatus> = {};
    const q = new PickQueue(send, (ids, s) => ids.forEach((id) => (status[id] = s)));
    return { q, status };
  }
  const echo = () => vi.fn<SendPicks>(async (picks) => ({ savedIds: picks.map((p) => p.matchId) }));

  it("agrupa los toques seguidos en una sola petición con el último valor", async () => {
    const send = echo();
    const { q, status } = setup(send);
    q.set(1, score(1, 0));
    q.set(1, score(2, 0));
    q.set(2, { home: null, away: null, outcome: "D" });
    await vi.advanceTimersByTimeAsync(600);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toEqual([{ matchId: 1, home: 2, away: 0 }, { matchId: 2, outcome: "D" }]);
    expect(status).toEqual({ 1: "saved", 2: "saved" });
  });

  it("sin red: avisa, reintenta sola y no pierde el cambio más nuevo", async () => {
    const send = echo().mockRejectedValueOnce(new Error("red"));
    const { q, status } = setup(send);
    q.set(1, score(1, 1));
    await vi.advanceTimersByTimeAsync(600);
    expect(status[1]).toBe("retry");
    q.set(1, score(3, 1));
    await vi.advanceTimersByTimeAsync(1000);
    expect(send.mock.calls.at(-1)![0]).toEqual([{ matchId: 1, home: 3, away: 1 }]);
    expect(status[1]).toBe("saved");
  });

  it("un cambio hecho durante el envío se manda después, y no se da por guardado antes", async () => {
    let release = () => {};
    const send = vi.fn<SendPicks>((picks) => new Promise((r) => (release = () => r({ savedIds: picks.map((p) => p.matchId) }))));
    const { q, status } = setup(send);
    q.set(1, score(1, 0));
    await vi.advanceTimersByTimeAsync(600);
    q.set(1, score(1, 2));
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(status[1]).toBe("saving");
    await vi.advanceTimersByTimeAsync(600);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(send.mock.calls[1][0]).toEqual([{ matchId: 1, home: 1, away: 2 }]);
    expect(status[1]).toBe("saved");
  });

  it("si el partido ya cerró lo marca, y al salir envía lo pendiente sin esperar", async () => {
    const send = vi.fn<SendPicks>(async () => ({ savedIds: [] }));
    const { q, status } = setup(send);
    q.set(9, score(0, 0));
    q.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(send).toHaveBeenCalledWith([{ matchId: 9, home: 0, away: 0 }]);
    expect(status[9]).toBe("closed");
  });

  for (const how of ["falla", "llega tarde"])
    it(`si un envío viejo ${how} después de uno nuevo, en el servidor queda el nuevo`, async () => {
      const server: Record<number, string> = {};
      const calls: { ok: () => void; ko: () => void }[] = [];
      const send = vi.fn<SendPicks>(
        (picks) =>
          new Promise((res, rej) =>
            calls.push({
              ok: () => {
                for (const p of picks) server[p.matchId] = `${p.home}-${p.away}`;
                res({ savedIds: picks.map((p) => p.matchId) });
              },
              ko: () => rej(new Error("red")),
            }),
          ),
      );
      const { q, status } = setup(send);
      q.set(1, score(1, 0));
      await vi.advanceTimersByTimeAsync(600);
      q.set(1, score(3, 0));
      q.flush();
      calls[1].ok();
      await vi.advanceTimersByTimeAsync(0);
      if (how === "falla") calls[0].ko();
      else calls[0].ok();
      await vi.advanceTimersByTimeAsync(2000);
      calls[2].ok();
      await vi.advanceTimersByTimeAsync(2000);
      expect(server[1]).toBe("3-0");
      expect(status[1]).toBe("saved");
      expect(send).toHaveBeenCalledTimes(3);
    });
});
