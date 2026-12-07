"use client";

import { useState, type ReactNode } from "react";
import { resolveLogo } from "@/lib/logos";
import { orderRoster, playoffRankLabel } from "@/lib/rosterOrder";
import { formatRating, ratingClass, ratingTone } from "@/lib/rating";
import type { StageRosterTeam } from "@/lib/queries";
import { cx } from "@/lib/ui";

export function PicksFrame({ teams, kind = "swiss", children }: { teams: StageRosterTeam[]; kind?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const showRoster = teams.length > 0;
  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-3 xl:flex-row">
      {showRoster ? (
        <aside className={cx("w-full xl:order-first xl:w-[360px] xl:shrink-0", open ? "order-last block" : "hidden xl:block")}>
          <RosterGrid teams={teams} kind={kind} />
        </aside>
      ) : null}
      <div className="w-full min-w-0 xl:flex-1">
        {showRoster ? (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="mb-2 h-8 rounded-lg border border-white/15 px-3 text-xs font-semibold text-zinc-200 xl:hidden"
          >
            {open ? "Hide teams" : "Teams"}
          </button>
        ) : null}
        {children}
      </div>
    </div>
  );
}

function RosterGrid({ teams, kind }: { teams: StageRosterTeam[]; kind: string }) {
  const ordered = orderRoster(teams, kind);
  const playoff = kind === "playoff";
  return (
    <div>
      <div className="grid grid-cols-2 content-start gap-1">
        {ordered.map((team, index) => (
          <TeamCard key={team.teamId} team={team} rank={playoff ? playoffRankLabel(index + 1, team) : null} />
        ))}
      </div>
      <p className="mt-1 text-center text-[10px] leading-tight text-zinc-500">HLTV Rating 3.0 · time on current team</p>
    </div>
  );
}

function TeamCard({ team, rank }: { team: StageRosterTeam; rank: string | null }) {
  const logo = resolveLogo(team);
  return (
    <article className="rounded-md border border-white/10 bg-zinc-900/80 px-1.5 py-0.5">
      <div className="flex items-start gap-1">
        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center overflow-hidden rounded bg-zinc-800">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[8px] font-bold text-zinc-300">{team.shortName.slice(0, 2)}</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold leading-tight text-white" title={team.name}>
            {team.name}
          </p>
          <p className="truncate text-[10px] font-semibold leading-tight text-white" title={rank ?? undefined}>
            {rank ?? (
              <>
                #{team.seed}
                {team.worldRank != null ? <span className="ml-1 font-medium text-zinc-400">VRS #{team.worldRank}</span> : null}
              </>
            )}
          </p>
        </div>
      </div>
      <ul className="mt-0.5">
        {team.players.map((player) => (
          <li key={player.id} className="flex items-baseline justify-between gap-1 text-[12px] leading-[13px]">
            <span className="min-w-0 truncate text-zinc-300">{player.nickname}</span>
            <span className={cx("shrink-0 tabular-nums", ratingClass(ratingTone(player.rating)))}>{formatRating(player.rating)}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
