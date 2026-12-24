import { BR_TIMEZONE } from "@/lib/date";

const DAY_MS = 86_400_000;

export type RankingPhase = "before" | "running" | "ended";

export function rankingPhase(r: { starts_at: string; ends_at: string }, now = new Date()): RankingPhase {
  if (now.getTime() < Date.parse(r.starts_at)) return "before";
  return now.getTime() < Date.parse(r.ends_at) ? "running" : "ended";
}

/** Dias até o início (antes) ou até o fim (durante). O último dia conta como 1. */
export function rankingDaysLeft(r: { starts_at: string; ends_at: string }, now = new Date()): number {
  const target = rankingPhase(r, now) === "before" ? r.starts_at : r.ends_at;
  return Math.max(0, Math.ceil((Date.parse(target) - now.getTime()) / DAY_MS));
}

const dayMonth = (ms: number) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: BR_TIMEZONE, day: "2-digit", month: "2-digit" }).format(new Date(ms));

/** "01/03 a 31/05" (ends_at é exclusivo) */
export const rankingPeriod = (r: { starts_at: string; ends_at: string }) =>
  `${dayMonth(Date.parse(r.starts_at))} a ${dayMonth(Date.parse(r.ends_at) - 1)}`;

export const aulas = (n: number) => `${n} ${n === 1 ? "aula" : "aulas"}`;
