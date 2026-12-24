import { describe, expect, it, vi } from "vitest";
import { retryWhenPoolerFull } from "@/lib/db/retry";

const full = () => new Error("(EMAXCONN) max client connections reached, limit: 200");

describe("retryWhenPoolerFull", () => {
  it("reintenta si el pooler está lleno", async () => {
    const run = vi.fn().mockRejectedValueOnce(full()).mockRejectedValueOnce(full()).mockResolvedValue(7);
    await expect(retryWhenPoolerFull(run, [1, 1, 1])).resolves.toBe(7);
    expect(run).toHaveBeenCalledTimes(3);
  });
  it("nunca repite otros errores (la consulta pudo ejecutarse)", async () => {
    const run = vi.fn().mockRejectedValue(new Error("duplicate key"));
    await expect(retryWhenPoolerFull(run, [1, 1])).rejects.toThrow("duplicate key");
    expect(run).toHaveBeenCalledTimes(1);
  });
});
