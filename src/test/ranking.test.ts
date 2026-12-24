import { describe, expect, it } from "vitest";
import { rankingDaysLeft, rankingPeriod, rankingPhase } from "@/lib/ranking";

const r = { starts_at: "2027-01-01T00:00:00-03:00", ends_at: "2027-04-01T00:00:00-03:00" };

describe("ranking", () => {
  it("fase vira no horário de Brasília", () => {
    expect(rankingPhase(r, new Date("2026-12-31T23:59:59-03:00"))).toBe("before");
    expect(rankingPhase(r, new Date("2027-01-01T00:00:00-03:00"))).toBe("running");
    expect(rankingPhase(r, new Date("2027-03-31T23:59:59-03:00"))).toBe("running");
    expect(rankingPhase(r, new Date("2027-04-01T00:00:00-03:00"))).toBe("ended");
  });
  it("conta os dias que faltam, com o último dia valendo 1", () => {
    expect(rankingDaysLeft(r, new Date("2026-12-30T00:00:00-03:00"))).toBe(2);
    expect(rankingDaysLeft(r, new Date("2027-03-31T12:00:00-03:00"))).toBe(1);
    expect(rankingDaysLeft(r, new Date("2027-05-01T00:00:00-03:00"))).toBe(0);
  });
  it("mostra o último dia válido, não o exclusivo", () => {
    expect(rankingPeriod(r)).toBe("01/01 a 31/03");
  });
});
