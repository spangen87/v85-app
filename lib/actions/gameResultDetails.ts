"use server";

import { createClient } from "@/lib/supabase/server";
import type { GameResultDetails } from "@/lib/systemResult";

export async function getGameResultDetails(gameId: string): Promise<GameResultDetails> {
  const db = await createClient();
  // Filtrera vinnarna i den inbäddade relationen, utan !inner: en avdelning
  // som saknar resultat måste finnas kvar så att vi inte summerar ett delfacit.
  const { data, error } = await db
    .from("races")
    .select("race_number, starters(horse_id, start_number, bet_distribution, horses(name))")
    .eq("game_id", gameId)
    .eq("starters.finish_position", 1);

  if (error) return {};

  type RaceRow = {
    race_number: number;
    starters: {
      horse_id: string;
      start_number: number;
      bet_distribution: number | null;
      horses: { name: string } | null;
    }[];
  };
  return Object.fromEntries(((data ?? []) as unknown as RaceRow[]).map((race) => [
    race.race_number,
    race.starters.map((winner) => ({
      horseId: winner.horse_id,
      startNumber: winner.start_number,
      name: winner.horses?.name ?? null,
      streckPct: winner.bet_distribution,
    })).sort((a, b) => a.startNumber - b.startNumber),
  ]));
}
