import { appChanceForField } from "./calibrated";
import { scratchedMask } from "./fundamental";

export interface EvaluationChanceRow {
  start_number: number;
  odds: number | null;
  bet_distribution: number | null;
  fundamental_p: number | null;
  races: { game_id: string; start_time: string | null } | null;
}

export type OddsFetchTimes = ReadonlyMap<string, string>;

/** Historisk Chans med Grund sparad vid omgångshämtningen. Ingen utfallsdata är indata. */
export function evaluationChance(rows: EvaluationChanceRow[], fetchedAt?: OddsFetchTimes) {
  const race = rows[0]?.races;
  const mask = scratchedMask(rows);
  const { p, mode } = appChanceForField(rows.map((s, i) => ({
    start_number: s.start_number,
    odds: s.odds,
    streck: s.bet_distribution,
    grund: s.fundamental_p,
    scratched: mask[i],
  })), {
    startTime: race?.start_time,
    oddsFetchedAt: race ? fetchedAt?.get(race.game_id) : null,
  });
  return { p, mask, mode };
}
