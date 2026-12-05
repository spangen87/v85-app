import type { SystemSelection } from "./types";

export interface ResultWinner {
  horseId: string;
  startNumber: number;
  name: string | null;
  streckPct: number | null;
}

/** Avdelningar utan bekräftad vinnare finns med som tomma listor. */
export type GameResultDetails = Record<number, ResultWinner[]>;

export interface SystemResult {
  totalRaces: number;
  missed: { raceNumber: number; winners: ResultWinner[] }[];
  spikes: { held: number; total: number };
}

/** Beskriv bara ett fullständigt facit som stämmer med det sparade resultatet. */
export function explainSystemResult(
  selections: SystemSelection[],
  score: number | null,
  results: GameResultDetails,
): SystemResult | null {
  const raceNumbers = Object.keys(results).map(Number).sort((a, b) => a - b);
  if (score == null || raceNumbers.length === 0 || !raceNumbers.every((n, i) => n === i + 1 && results[n].length > 0)) return null;

  const selected = new Map<number, Set<string>>();
  for (const { race_number, horses } of selections) {
    if (!results[race_number] || selected.has(race_number)) return null;
    selected.set(race_number, new Set(horses.map((h) => h.horse_id)));
  }

  const missed: SystemResult["missed"] = [];
  const spikes = { held: 0, total: 0 };
  for (const raceNumber of raceNumbers) {
    const picks = selected.get(raceNumber);
    const winners = results[raceNumber];
    const hit = winners.some((winner) => picks?.has(winner.horseId));
    if (!hit) missed.push({ raceNumber, winners });
    if (picks?.size === 1) {
      spikes.total++;
      if (hit) spikes.held++;
    }
  }

  if (raceNumbers.length - missed.length !== score) return null;
  return { totalRaces: raceNumbers.length, missed, spikes };
}
