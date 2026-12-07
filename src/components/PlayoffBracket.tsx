"use client";

import { useState, useTransition } from "react";
import { saveBracket } from "@/app/actions/picks";
import { resolveLogo } from "@/lib/logos";
import { displayOdds } from "@/lib/odds/price";
import { picksFromPlayoff, projectPlayoff, type PlayoffPick } from "@/lib/playoff";
import { pairKey } from "@/lib/swiss";
import { ResetControl, SaveStatus } from "@/components/SaveState";
import { cx } from "@/lib/ui";

type Side = {
  teamId: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
  seed: number;
  vrsPoints?: number | null;
};

export function PlayoffBracket({
  stageId,
  locked,
  readOnly = false,
  teams,
  initialPicks,
  finalFormat,
}: {
  stageId: string;
  locked: boolean;
  readOnly?: boolean;
  teams: Side[];
  initialPicks: PlayoffPick[];
  finalFormat: "bo3" | "bo5";
}) {
  const [picks, setPicks] = useState(initialPicks);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const board = projectPlayoff({ teams, picks, finalFormat });
  const byId = new Map(teams.map((team) => [team.teamId, team]));

  const frozen = locked || readOnly;

  function commit(next: PlayoffPick[]) {
    const clean = picksFromPlayoff(projectPlayoff({ teams, picks: next, finalFormat }).matches);
    setPicks(clean);
    if (frozen) return;
    setFailed(false);
    startTransition(async () => {
      const saved = await saveBracket(stageId, clean);
      setFailed(!saved?.ok);
    });
  }

  function choose(match: (typeof board.matches)[number], teamId: string) {
    if (frozen || !match.teamAId || !match.teamBId) return;
    const key = pairKey(match.teamAId, match.teamBId);
    const kept = picks.filter((pick) => pick.round < match.round || (pick.round === match.round && pairKey(pick.teamAId, pick.teamBId) !== key));
    commit([
      ...kept,
      { round: match.round, teamAId: match.teamAId, teamBId: match.teamBId, winnerId: teamId, scoreA: null, scoreB: null },
    ]);
  }

  const columns = [
    { title: "Quarterfinals", round: 1 },
    { title: "Semifinals", round: 2 },
    { title: "Final", round: 3 },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-zinc-400">Quarterfinals and semifinals are Bo3. The final is {finalFormat === "bo5" ? "Bo5" : "Bo3"}.</p>
        {readOnly ? (
          <span className="text-[11px] font-semibold text-zinc-500">View only</span>
        ) : (
          <div className="flex items-center gap-3">
            <SaveStatus locked={locked} pending={pending} failed={failed} />
            <ResetControl disabled={locked || picks.length === 0} onReset={() => commit([])} />
          </div>
        )}
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-6">
          {columns.map((column) => (
            <section key={column.round} className="w-56 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">{column.title}</h2>
              {board.matches
                .filter((match) => match.round === column.round)
                .map((match) => {
                  const teamA = match.teamAId ? byId.get(match.teamAId) : null;
                  const teamB = match.teamBId ? byId.get(match.teamBId) : null;
                  const line = teamA && teamB ? displayOdds({ pointsA: teamA.vrsPoints, pointsB: teamB.vrsPoints }) : null;
                  const sides = [
                    { team: teamA ?? null, quote: line ? { odds: line.oddsA, percent: line.percentA, favorite: line.oddsA <= line.oddsB } : null },
                    { team: teamB ?? null, quote: line ? { odds: line.oddsB, percent: line.percentB, favorite: line.oddsB < line.oddsA } : null },
                  ];
                  return (
                    <article key={match.label} className="space-y-1 rounded-2xl border border-white/10 bg-[#1a2230] p-2">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-[10px] text-zinc-500">
                          {match.label} · {match.format === "bo5" ? "Bo5" : "Bo3"}
                        </p>
                        {line?.projected ? <span className="text-[8px] font-semibold uppercase tracking-wide text-zinc-500">Proj</span> : null}
                      </div>
                      {sides.map((side, index) => {
                        const selected = Boolean(side.team && match.winnerId === side.team.teamId);
                        return (
                          <button
                            key={`${match.label}-${index}`}
                            type="button"
                            disabled={frozen || !side.team}
                            onClick={() => side.team && choose(match, side.team.teamId)}
                            className={cx(
                              "flex h-11 w-full items-center gap-2 rounded-xl px-2 text-left",
                              selected ? "bg-emerald-400/15 ring-1 ring-emerald-300" : "bg-white/5",
                            )}
                          >
                            <Mark team={side.team} />
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{side.team ? side.team.shortName : "Waiting"}</span>
                            {side.quote ? <OddsPill odds={side.quote.odds} percent={side.quote.percent} favorite={side.quote.favorite} /> : null}
                          </button>
                        );
                      })}
                    </article>
                  );
                })}
            </section>
          ))}
        </div>
      </div>
      <p className="text-[10px] text-zinc-500">Odds for fun · don&apos;t affect scoring. PROJ marks a price with no book line.</p>
    </div>
  );
}

function OddsPill({ odds, percent, favorite }: { odds: number; percent: number; favorite: boolean }) {
  return (
    <span
      className={cx(
        "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold tabular-nums",
        favorite ? "bg-amber-400/20 text-amber-100" : "bg-white/5 text-zinc-400",
      )}
    >
      {odds.toFixed(2)} · {percent}%
    </span>
  );
}

function Mark({ team }: { team: Side | null | undefined }) {
  const [broken, setBroken] = useState(false);
  if (!team) return <span className="grid h-8 w-8 place-items-center rounded-full bg-zinc-800 text-[10px] text-zinc-500">?</span>;
  const logo = resolveLogo(team);
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-zinc-800 text-[10px] font-bold">
      {logo && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="h-full w-full object-contain" onError={() => setBroken(true)} />
      ) : (
        team.shortName.slice(0, 3).toUpperCase()
      )}
    </span>
  );
}
