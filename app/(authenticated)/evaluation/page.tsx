import { createClient } from "@/lib/supabase/server";
import { isAdmin, getAuthUser } from "@/lib/supabase/guards";
import { EvaluationPanel } from "@/components/EvaluationPanel";
import { computeEvaluation, type EvalStarterRow } from "@/lib/evaluation";
import { computeBadgeStats, type BadgeStarterRow } from "@/lib/badgeStats";
import { PageHeader } from "@/components/ui";
import { redirect } from "next/navigation";

interface GameSummary {
  game_id: string;
  date: string;
  game_type: string;
  track: string;
  has_results: boolean;
}

export default async function EvaluationPage() {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const { data: allGamesData } = await supabase
    .from("games")
    .select("id, date, game_type, track")
    .order("date", { ascending: false })
    .limit(100);

  // Alla startande (även de som galopperat) — sidvis,
  // Supabase returnerar högst 1 000 rader per anrop
  const rows: (EvalStarterRow & BadgeStarterRow)[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: page } = await supabase
      .from("starters")
      .select(`
        race_id, start_number, fundamental_p, finish_position,
        odds, bet_distribution, earnings_total, starts_total, last_5_results,
        shoes_reported, shoes_front, shoes_back, shoes_front_changed, shoes_back_changed,
        races ( race_number, game_id, start_time, games ( id, date, game_type, track ) ),
        horses ( name )
      `)
      .order("race_id")
      .order("start_number")
      .range(from, from + 999);
    rows.push(...((page ?? []) as unknown as (EvalStarterRow & BadgeStarterRow)[]));
    if (!page || page.length < 1000) break;
  }

  const { data: allRacesData } = await supabase
    .from("races")
    .select("id, game_id");

  const resultedRacesData: { race_id: string; races: { game_id: string } | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data: page } = await supabase
      .from("starters")
      .select("race_id, races(game_id)")
      .not("finish_position", "is", null)
      .order("race_id")
      .order("start_number")
      .range(from, from + 999);
    resultedRacesData.push(...((page ?? []) as unknown as { race_id: string; races: { game_id: string } | null }[]));
    if (!page || page.length < 1000) break;
  }

  // En tidsstämpel per omgång, utan att ladda samtliga ögonblicksbilder.
  // Om migrationen saknas, används den försiktiga vikten för okänd tid.
  const gameIds = [...new Set(rows.flatMap((s) =>
    s.finish_position === 1 && s.races ? [s.races.game_id] : []
  ))];
  const fetchedAt = new Map<string, string>();
  for (let from = 0; from < gameIds.length; from += 500) {
    const { data, error } = await supabase.rpc("latest_odds_fetches", { game_ids: gameIds.slice(from, from + 500) });
    if (error) {
      console.warn("latest_odds_fetches:", error.message);
      break;
    }
    for (const row of (data ?? []) as { game_id: string; captured_at: string }[]) {
      fetchedAt.set(row.game_id, row.captured_at);
    }
  }
  const { overall, games } = computeEvaluation(rows, fetchedAt);
  const badges = computeBadgeStats(rows, fetchedAt);

  const racesWithResultsByGame = new Map<string, Set<string>>();
  for (const row of (resultedRacesData ?? []) as unknown as { race_id: string; races: { game_id: string } | null }[]) {
    const gameId = row.races?.game_id;
    const raceId = row.race_id;
    if (gameId && raceId) {
      if (!racesWithResultsByGame.has(gameId)) racesWithResultsByGame.set(gameId, new Set());
      racesWithResultsByGame.get(gameId)!.add(raceId);
    }
  }

  const totalRacesByGame = new Map<string, number>();
  for (const race of (allRacesData ?? [])) {
    totalRacesByGame.set(race.game_id, (totalRacesByGame.get(race.game_id) ?? 0) + 1);
  }

  const allGames: GameSummary[] = (allGamesData ?? []).map((g) => {
    const resultRaceCount = racesWithResultsByGame.get(g.id)?.size ?? 0;
    const totalRaceCount = totalRacesByGame.get(g.id) ?? 0;
    return {
      game_id: g.id,
      date: g.date,
      game_type: g.game_type,
      track: g.track,
      has_results: totalRaceCount > 0 && resultRaceCount >= totalRaceCount,
    };
  });

  return (
    <main className="min-h-screen" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <PageHeader title="Utvärdering" sub="Hur märkena och toppvalen har gått" />
      <div className="ta-page">
        <EvaluationPanel badges={badges} overall={overall} games={games} allGames={allGames} isAdmin={isAdmin(user.id)} />
      </div>
    </main>
  );
}
