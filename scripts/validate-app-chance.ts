/**
 * Jämför samma förhandsbilder mot facit utan att träna om modellerna.
 * npx tsx scripts/validate-app-chance.ts snapshots.json 2026-11-10
 */
import { readFileSync } from "node:fs";
import { appChanceForField, computeCalibratedChance, type CalibratedInput } from "../lib/calibrated";
import { computeWinProbabilities } from "../lib/probability";

interface Snapshot {
  race_id: string;
  start_time: string;
  captured_at: string;
  winner_start_number: number;
  starters: CalibratedInput[];
}

interface Sample {
  snapshot: Snapshot;
  bucket: string;
  start: number;
  captured: number;
}

const [file, cutoffArg] = process.argv.slice(2);
const cutoff = Date.parse(cutoffArg ?? "");
if (!file || !/^\d{4}-\d{2}-\d{2}$/.test(cutoffArg ?? "") || !Number.isFinite(cutoff)) {
  throw new Error("Användning: npx tsx scripts/validate-app-chance.ts snapshots.json ÅÅÅÅ-MM-DD");
}
const snapshots: Snapshot[] = JSON.parse(readFileSync(file, "utf8"));
if (!Array.isArray(snapshots)) throw new Error("Förväntade en JSON-lista med ögonblicksbilder.");

const samples = new Map<string, Sample>();
for (const snapshot of snapshots) {
  const start = Date.parse(snapshot.start_time);
  const captured = Date.parse(snapshot.captured_at);
  if (!Number.isFinite(start) || !Number.isFinite(captured) || captured >= start || start < cutoff || !snapshot.race_id) continue;
  const starters = snapshot.starters.filter((h) => !h.scratched);
  // Samma urval för alla modeller. Utan aktuell marknad går inte den
  // tidsberoende oddsblandningen att jämföra. Vinnaren måste ingå i bilden.
  if (starters.length < 2 || !starters.some((h) => h.start_number === snapshot.winner_start_number) ||
      !starters.some((h) => (h.odds ?? 0) > 0) || !starters.some((h) => (h.streck ?? 0) > 0)) continue;
  const minutes = (start - captured) / 60_000;
  const bucket = minutes <= 30 ? "0–30 min" : minutes < 360 ? "30 min–6 h" : "6 h eller mer";
  const key = JSON.stringify([snapshot.race_id, bucket]);
  if ((samples.get(key)?.captured ?? -Infinity) < captured) samples.set(key, { snapshot, bucket, start, captured });
}

const totals = new Map<string, { n: number; old: number; fixed: number; app: number }>();
const loss = (p: number) => -Math.log(Math.max(p, 1e-12));
for (const { snapshot, bucket, start } of samples.values()) {
  const field = snapshot.starters.filter((h) => !h.scratched);
  const i = field.findIndex((h) => h.start_number === snapshot.winner_start_number);
  const old = computeWinProbabilities(field.map((h) => ({ odds: h.odds, bet_distribution: h.streck })))[i].p;
  const fixed = computeCalibratedChance(field).p[i];
  const app = appChanceForField(field, { startTime: snapshot.start_time, oddsFetchedAt: snapshot.captured_at }).p[i];
  const month = new Date(start).toISOString().slice(0, 7);
  for (const key of [`Totalt · ${bucket}`, `${month} · ${bucket}`]) {
    const row = totals.get(key) ?? { n: 0, old: 0, fixed: 0, app: 0 };
    row.n++;
    row.old += loss(old);
    row.fixed += loss(fixed);
    row.app += loss(app);
    totals.set(key, row);
  }
}

if (samples.size === 0) throw new Error("Inga användbara förhandsbilder efter gränsdatumet.");
const mean = (v: number, n: number) => Number((v / n).toFixed(4));
console.table([...totals].sort(([a], [b]) => a.localeCompare(b)).map(([grupp, r]) => ({
  grupp, lopp: r.n, "Tidigare 50/50": mean(r.old, r.n), "Fasta vikter": mean(r.fixed, r.n), "Gemensam Chans": mean(r.app, r.n),
})));
