import { placementsFromSavedPicks, type BracketPick } from "@/lib/bracket";
import { gradePlacementPick } from "@/lib/results";
import { SLOT_LABEL, type Slot } from "@/lib/types";
import { cardClass, cx } from "@/lib/ui";

const ORDER: Slot[] = ["perfect", "winless", "advance"];

const toneClass = {
  correct: "text-emerald-200",
  wrong: "text-rose-200",
  pending: "text-zinc-400",
};

export function SavedPlacements({
  teams,
  picks,
  records,
}: {
  teams: Array<{ teamId: string; shortName: string; seed: number }>;
  picks: BracketPick[];
  records: Map<string, { wins: number; losses: number }>;
}) {
  const nameOf = new Map(teams.map((team) => [team.teamId, team]));
  const slots = placementsFromSavedPicks(
    teams.map((team) => ({ teamId: team.teamId, seed: team.seed })),
    picks,
  );

  return (
    <div className="space-y-3">
      <p className={`${cardClass} p-3 text-sm text-zinc-300`}>
        Stage 2 scores the 3-0, 0-3, and advance picks from the bracket that was saved. A correct 3-0 or 0-3 is 5 points. A correct advance is 2, and only when that team finishes 3-1 or 3-2. Matchups are not scored.
      </p>
      {slots.length === 0 ? (
        <p className={`${cardClass} p-4 text-sm text-zinc-400`}>No 3-0, 0-3, or advance picks in this saved bracket.</p>
      ) : (
        ORDER.map((slot) => {
          const rows = slots
            .filter((row) => row.slot === slot)
            .sort((a, b) => (nameOf.get(a.teamId)?.seed ?? 99) - (nameOf.get(b.teamId)?.seed ?? 99));
          if (rows.length === 0) return null;
          return (
            <section key={slot} className={`${cardClass} p-3`}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">{SLOT_LABEL[slot]}</h2>
              <ul className="mt-2 divide-y divide-white/5">
                {rows.map((row) => {
                  const record = records.get(row.teamId) ?? { wins: 0, losses: 0 };
                  const grade = gradePlacementPick(row.slot, record.wins, record.losses);
                  const label = grade.tone === "pending" ? "pending" : grade.tone === "correct" ? `+${grade.points}` : "wrong";
                  return (
                    <li key={row.teamId} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                      <span className="font-medium">{nameOf.get(row.teamId)?.shortName ?? "Team"}</span>
                      <span className={cx("tabular-nums", toneClass[grade.tone])}>
                        {record.wins}-{record.losses} · {label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
