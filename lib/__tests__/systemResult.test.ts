import { explainSystemResult, type GameResultDetails } from "../systemResult";

const winner = (horseId: string, startNumber: number) => ({ horseId, startNumber, name: null, streckPct: null });
const sel = (race_number: number, ...ids: string[]) => ({
  race_number, horses: ids.map((horse_id, i) => ({ horse_id, start_number: i + 1, horse_name: horse_id })),
});
const results: GameResultDetails = { 1: [winner("a", 4)], 2: [winner("b", 2)], 3: [winner("c", 2)] };

describe("explainSystemResult", () => {
  it("hittar missade avdelningar, vinnare och spikar efter häst-id", () => {
    expect(explainSystemResult([sel(3, "c"), sel(1, "x"), sel(2, "b", "y")], 2, results)).toEqual({
      totalRaces: 3, missed: [{ raceNumber: 1, winners: results[1] }], spikes: { held: 1, total: 2 },
    });
  });
  it("visar alla rätt och skiljer spikar från garderade avdelningar", () => {
    expect(explainSystemResult([sel(1, "a", "x"), sel(2, "b", "y"), sel(3, "c", "z")], 3, results)).toMatchObject({
      missed: [], spikes: { held: 0, total: 0 },
    });
  });
  it("visar alla delade vinnare i en missad avdelning", () => {
    const tied = { 1: [winner("a", 1), winner("b", 2)] };
    expect(explainSystemResult([sel(1, "x")], 0, tied)?.missed[0].winners).toEqual(tied[1]);
    expect(explainSystemResult([sel(1, "b")], 1, tied)?.missed).toEqual([]);
  });
  it("avstår vid ofullständigt facit, olika score, dubblett eller fel omgång", () => {
    expect(explainSystemResult([sel(1, "a")], 1, { 1: results[1], 2: [] })).toBeNull();
    expect(explainSystemResult([sel(1, "a")], 1, { 1: results[1], 3: results[3] })).toBeNull();
    expect(explainSystemResult([sel(1, "a")], null, results)).toBeNull();
    expect(explainSystemResult([sel(1, "a")], 2, results)).toBeNull();
    expect(explainSystemResult([sel(1, "a"), sel(1, "b")], 1, results)).toBeNull();
    expect(explainSystemResult([sel(1, "a"), sel(4, "z")], 1, results)).toBeNull();
  });
});
