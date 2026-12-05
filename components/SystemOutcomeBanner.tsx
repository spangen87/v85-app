"use client";

import { useState, useSyncExternalStore, useCallback } from "react";
import Link from "next/link";
import { SystemResultSummary } from "@/components/SystemResultSummary";
import type { GradedOutcome } from "@/lib/actions/outcome";

const DISMISS_KEY_PREFIX = "outcome-dismissed-";

// localStorage ändras bara via dismiss-knappen i samma komponent —
// ingen extern prenumeration behövs
const emptySubscribe = () => () => {};

/**
 * "Resultaten är klara"-banner på startsidan: visar hur användarens och
 * sällskapets system gick i den senaste rättade omgången. Avfärdas per
 * omgång (localStorage) och återkommer först vid nästa rättade omgång.
 */
export function SystemOutcomeBanner({ outcome }: { outcome: GradedOutcome | null }) {
  const gameId = outcome?.game.id ?? "";
  // Hydreringssäker localStorage-läsning: servern behandlar bannern som dold,
  // klienten läser verkligt värde efter hydrering — utan setState i effekt
  const storedDismissed = useSyncExternalStore(
    emptySubscribe,
    useCallback(() => {
      try {
        return localStorage.getItem(DISMISS_KEY_PREFIX + gameId) != null;
      } catch {
        return false;
      }
    }, [gameId]),
    () => true
  );
  const [dismissedGameId, setDismissedGameId] = useState<string | null>(null);

  if (!outcome || storedDismissed || dismissedGameId === gameId) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY_PREFIX + gameId, "1");
    } catch {
      // localStorage otillgänglig — bannern döljs ändå för sessionen
    }
    setDismissedGameId(gameId);
  }

  const { game, systems, bestScore } = outcome;
  const shown = systems.slice(0, 5);

  return (
    <section
      className="mb-6 rounded-xl overflow-hidden"
      style={{
        border: "1px solid color-mix(in oklab, var(--tn-p1) 35%, var(--tn-border))",
        background: "linear-gradient(180deg, color-mix(in oklab, var(--tn-p1) 7%, var(--tn-bg-card)), var(--tn-bg-card) 70%)",
      }}
    >
      <div className="px-4 pt-3 pb-2 flex items-center gap-2">
        <span aria-hidden="true">🏆</span>
        <h2 className="tn-eyebrow flex-1">
          Resultaten är rättade — {game.game_type} {game.date}
          {game.track ? ` · ${game.track}` : ""}
        </h2>
        <button
          onClick={dismiss}
          className="text-sm leading-none"
          style={{ color: "var(--tn-text-faint)", background: "none", border: "none", cursor: "pointer" }}
          aria-label="Dölj resultatbannern"
        >
          ✕
        </button>
      </div>
      <ul>
        {shown.map((s) => (
          <li key={s.id}>
            <Link
              href={`${s.group_id ? `/sallskap/${encodeURIComponent(s.group_id)}?tab=spel&` : "/system?"}game=${encodeURIComponent(game.id)}#system-${encodeURIComponent(s.id)}`}
              className="flex items-center gap-2 px-4 py-2 text-sm transition hover:underline"
              style={{ borderTop: "1px solid var(--tn-border)" }}
            >
              <span
                className="tn-mono text-xs font-bold px-1.5 py-0.5 rounded shrink-0"
                style={
                  s.score === bestScore
                    ? { background: "var(--tn-p1)", color: "#0a0e14" }
                    : { background: "var(--tn-bg-chip)", color: "var(--tn-text-dim)" }
                }
              >
                {s.race_count > 0 ? `${s.score}/${s.race_count}` : `${s.score} rätt`}
              </span>
              <span className="min-w-0 flex-1 truncate" style={{ color: "var(--tn-text)" }}>
                {s.name}
                <span style={{ color: "var(--tn-text-dim)" }}>
                  {" — "}
                  {s.is_own ? "ditt system" : s.author_name}
                </span>
              </span>
              {s.group_name && (
                <span className="shrink-0 tn-mono text-[10px]" style={{ color: "var(--tn-text-faint)" }}>
                  {s.group_name}
                </span>
              )}
            </Link>
            {s.result && (
              <details className="px-4 pb-2">
                <summary className="ta-link ta-text-sm cursor-pointer">Vad avgjorde systemet?</summary>
                <SystemResultSummary result={s.result} />
              </details>
            )}
          </li>
        ))}
      </ul>
      {systems.length > shown.length && (
        <p className="px-4 py-2 text-xs" style={{ color: "var(--tn-text-faint)", borderTop: "1px solid var(--tn-border)" }}>
          + {systems.length - shown.length} system till. Se Mina system eller sällskapets Spel-flik.
        </p>
      )}
    </section>
  );
}
