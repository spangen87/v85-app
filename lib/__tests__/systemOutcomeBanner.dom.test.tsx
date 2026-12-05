/** @jest-environment jsdom */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { SystemOutcomeBanner } from "@/components/SystemOutcomeBanner";
import type { GradedOutcome } from "@/lib/actions/outcome";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

function outcome(id: string): GradedOutcome {
  return {
    game: { id, date: "2026-12-05", track: "Falun", game_type: "V64" },
    bestScore: 5,
    systems: [
      {
        id: "s1", name: "Vårt system", score: 5, total_rows: 12, author_name: "Spelare",
        is_own: true, group_id: "g1", group_name: "Gänget", race_count: 6,
        result: {
          totalRaces: 6, spikes: { held: 1, total: 2 },
          missed: [{ raceNumber: 5, winners: [{ horseId: "h9", startNumber: 9, name: "Vinnaren", streckPct: 4 }] }],
        },
      },
      {
        id: "s2", name: "Privat system", score: 3, total_rows: 2, author_name: "Spelare",
        is_own: true, group_id: null, group_name: null, race_count: 0, result: null,
      },
    ],
  };
}

describe("SystemOutcomeBanner", () => {
  let host: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    localStorage.clear();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });
  afterEach(() => { act(() => root.unmount()); host.remove(); });

  it("visar vad som avgjorde resultatet och länkar till rätt omgång och system", () => {
    act(() => root.render(<SystemOutcomeBanner outcome={outcome("g_1")} />));
    expect(host.textContent).toContain("5/6");
    expect(host.textContent).toContain("3 rätt");
    expect(host.querySelectorAll("details")).toHaveLength(1);
    expect(host.querySelector("details")?.textContent).toContain("Vinnaren");
    expect(host.querySelector("details")?.textContent).toContain("1 av 2 spikar höll.");
    expect(host.querySelector('a[href="/sallskap/g1?tab=spel&game=g_1#system-s1"]')).not.toBeNull();
    expect(host.querySelector('a[href="/system?game=g_1#system-s2"]')).not.toBeNull();
  });

  it("en stängd banner gömmer inte nästa omgång", () => {
    act(() => root.render(<SystemOutcomeBanner outcome={outcome("g_1")} />));
    act(() => host.querySelector("button")?.click());
    expect(host.textContent).toBe("");
    act(() => root.render(<SystemOutcomeBanner outcome={outcome("g_2")} />));
    expect(host.textContent).toContain("Resultaten är rättade");
  });
});
