import { computeEvaluation, type EvalStarterRow } from "../evaluation";

/** streck i procent och odds; toppvalet blir hästen med högst 50/50-Chans */
function r(race: string, nr: number, streck: number | null, odds: number | null, grund: number | null, pos: number | null): EvalStarterRow {
  return {
    race_id: race, start_number: nr, odds, bet_distribution: streck, fundamental_p: grund, finish_position: pos,
    races: { race_number: Number(race.slice(-1)), game_id: "G", games: { id: "G", date: "2026-09-20", game_type: "V85", track: "S" } },
    horses: { name: `H${nr}` },
  };
}

describe("computeEvaluation", () => {
  const rows = [
    // Lopp 1: Chans-favorit galopperar (ingen placering) — ska ändå räknas som toppval och miss
    r("G_1", 1, 60, 2, 0.5, null), r("G_1", 2, 25, 4, 0.3, 1), r("G_1", 3, 15, 8, 0.2, 2),
    // Lopp 2: båda träffar
    r("G_2", 1, 70, 1.5, 0.6, 1), r("G_2", 2, 30, 4, 0.4, 2),
    // Lopp 3: Grundchans saknas för en häst → räknas bara för Chans
    r("G_3", 1, 70, 1.5, null, 1), r("G_3", 2, 30, 4, 0.5, 2),
  ];
  const { overall, games } = computeEvaluation(rows);

  it("Chans räknas på alla startande, inte bara de som fullföljt", () => {
    expect(overall.races_evaluated).toBe(3);
    expect(overall.top_pick_win_rate).toBeCloseTo((2 / 3) * 100);
    expect(games[0].races[0].top_pick_name).toBe("H1");
  });
  it("Grundchans räknas bara där alla har värde", () => {
    expect(overall.fundamental_races_evaluated).toBe(2);
    expect(overall.fundamental_top_pick_win_rate).toBeCloseTo(50);
    expect(overall.fundamental_top_3_coverage_rate).toBeCloseTo(100);
  });
});

describe("computeEvaluation – strukna hästar och saknad marknad", () => {
  it("struken häst (saknar odds) räknas inte, loppet räknas bland övriga", () => {
    const { overall } = computeEvaluation([
      r("G_4", 1, 60, 1.8, 0.7, 1), r("G_4", 2, 35, 3, 0.3, 2), r("G_4", 3, 5, null, null, null),
    ]);
    expect(overall.races_evaluated).toBe(1);
    expect(overall.top_pick_win_rate).toBeCloseTo(100);
    expect(overall.fundamental_races_evaluated).toBe(1);
    expect(overall.fundamental_top_pick_win_rate).toBeCloseTo(100);
  });
  it("lopp där vinnaren saknar Grundchans räknas inte för Grund", () => {
    const { overall } = computeEvaluation([r("G_5", 1, 50, 2, null, 1), r("G_5", 2, 30, 3, 0.6, 2), r("G_5", 3, 20, 5, 0.4, 3)]);
    expect(overall.races_evaluated).toBe(1);
    expect(overall.fundamental_races_evaluated).toBe(0);
  });
  it("lopp utan odds och streck räknas inte", () => {
    const { overall } = computeEvaluation([r("G_6", 1, null, null, 0.6, 1), r("G_6", 2, null, null, 0.4, 2)]);
    expect(overall.races_evaluated).toBe(0);
  });
});
