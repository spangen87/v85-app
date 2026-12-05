import { fmtPct } from "@/lib/format";
import type { ResultWinner, SystemResult } from "@/lib/systemResult";

function winnerLabel(winner: ResultWinner) {
  const name = winner.name ? `Nummer ${winner.startNumber} ${winner.name}` : `Nummer ${winner.startNumber}`;
  return winner.streckPct != null && winner.streckPct > 0
    ? `${name} (streck ${fmtPct(winner.streckPct)})`
    : name;
}

export function SystemResultSummary({ result }: { result: SystemResult }) {
  const { missed, spikes } = result;
  const headline = missed.length === 0 ? "Alla rätt."
    : missed.length === 1 ? "En avdelning från alla rätt."
    : `${missed.length} avdelningar sprack.`;
  const spikeText = spikes.total === 0 ? "Inga spikar."
    : spikes.total === 1 ? (spikes.held === 1 ? "Spiken höll." : "Spiken sprack.")
    : `${spikes.held} av ${spikes.total} spikar höll.`;

  return (
    <section className="ta-text-sm" aria-label="Vad avgjorde systemet?">
      <p className="m-0"><strong>{headline}</strong> {spikeText}</p>
      {missed.length > 0 && (
        <ul className="mt-1 mb-0 pl-4">
          {missed.map(({ raceNumber, winners }) => (
            <li key={raceNumber}>
              {`Avd ${raceNumber}: ${winners.length === 1 ? "Vinnare" : "Delad seger"}: ${winners.map(winnerLabel).join(" och ")}.`}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
