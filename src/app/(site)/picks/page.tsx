import Link from "next/link";
import { Flash } from "@/components/Flash";
import { Countdown } from "@/components/Countdown";
import { Rules } from "@/components/Rules";
import { PicksFrame } from "@/components/TeamRoster";
import { PlayoffBracket } from "@/components/PlayoffBracket";
import { SavedPlacements } from "@/components/SavedPlacements";
import { SwissSimulator } from "@/components/SwissSimulator";
import { usesSavedPlacementScoring } from "@/lib/bracket";
import { getSessionPlayer } from "@/lib/auth";
import { listBrackets, listStageOdds, listStageRoster, stageBundle, listStages } from "@/lib/queries";
import { demoCookieOn } from "@/lib/auth";
import { allowDemoData } from "@/lib/logos";
import { stageUsesLiveOdds } from "@/lib/odds/price";
import { maybeRefreshOdds } from "@/lib/odds/refresh";
import { earliest, isLocked, lockInstant } from "@/lib/time";
import { cardClass, cx } from "@/lib/ui";
import { redirect } from "next/navigation";

export const metadata = { title: "Picks" };

export default async function PicksPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; error?: string; notice?: string }>;
}) {
  const player = await getSessionPlayer();
  if (!player) redirect("/");
  const query = await searchParams;
  const includeDemo = allowDemoData() && (player.isDemo || (await demoCookieOn()));
  const stages = await listStages(includeDemo);
  const stage = chooseStage(stages, query.stage, player.isDemo);
  if (!stage) {
    return <p className={`${cardClass} p-4 text-sm text-zinc-400`}>No stage is open yet.</p>;
  }

  const bundle = await stageBundle(stage.id);
  const liveOdds = stageUsesLiveOdds(stage.slug);
  if (liveOdds) void maybeRefreshOdds();
  const odds = liveOdds ? await listStageOdds(stage.id) : [];
  const roster = await listStageRoster(stage.id);
  const brackets = await listBrackets(stage.id);
  const mine = brackets.find((row) => row.playerId === player.id);
  const readOnly = player.isDemo && !stage.isDemo;
  const round1 = bundle.matches.filter((match) => match.round === 1);
  const firstStart = earliest(
    round1.map((match) => match.scheduledAt),
    stage.startsAt,
  );
  const timeLocked = isLocked(firstStart, new Date());
  const picksClosed = !stage.picksOpen;
  const slateLocked = readOnly || timeLocked || picksClosed;
  const placementOnly = usesSavedPlacementScoring(stage.slug);
  const records = new Map(bundle.standings.map((row) => [row.teamId, { wins: row.wins, losses: row.losses }]));

  return (
    <PicksFrame teams={roster} kind={stage.kind}>
    <div className="space-y-2">
      <Flash error={query.error} notice={query.notice} />
      <div>
        <h1 className="text-lg font-semibold tracking-tight">My picks</h1>
        <p className="text-xs text-zinc-400">
          {picksClosed ? "Picks are locked. You can look, but not change them." : <>Bracket <Countdown lockIso={lockInstant(firstStart).toISOString()} /></>}
        </p>
      </div>
      <StageTabs stages={stages} currentId={stage.id} />
      {picksClosed ? (
        <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-300">
          Locked. Every submitted bracket stays visible, and nobody can edit, clear, or resubmit.
        </p>
      ) : null}
      {readOnly ? (
        <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-zinc-300">
          Sample players can look at the real stage, but their picks stay on the sample stage.
        </p>
      ) : null}
      <div className="flex justify-end">
        <Link href={`/stages/${stage.slug}/compare`} className="text-sm font-semibold text-amber-300">
          Compare
        </Link>
      </div>
      {stage.kind === "playoff" ? (
        bundle.teams.length < 8 ? (
          <p className={`${cardClass} p-4 text-sm text-zinc-300`}>
            The eight playoff teams are not assigned yet. Quarterfinals are seeded 1 vs 8, 4 vs 5, 2 vs 7, and 3 vs 6 once they are.
          </p>
        ) : (
          <PlayoffBracket
            stageId={stage.id}
            locked={slateLocked}
            finalFormat={stage.finalFormat === "bo5" ? "bo5" : "bo3"}
            teams={bundle.teams.map((team) => ({
              teamId: team.teamId,
              name: team.name,
              shortName: team.shortName,
              logoUrl: team.logoUrl,
              seed: team.seed,
              worldRank: team.worldRank,
              vrsPoints: team.vrsPoints,
            }))}
            initialPicks={mine?.picks ?? []}
          />
        )
      ) : placementOnly ? (
        <SavedPlacements
          teams={bundle.teams.map((team) => ({ teamId: team.teamId, shortName: team.shortName, seed: team.seed }))}
          picks={mine?.picks ?? []}
          records={records}
        />
      ) : (
      <SwissSimulator
        stageId={stage.id}
        locked={slateLocked}
        teams={bundle.teams.map((team) => ({
          teamId: team.teamId,
          name: team.name,
          shortName: team.shortName,
          logoUrl: team.logoUrl,
          seed: team.seed,
          worldRank: team.worldRank,
          vrsPoints: team.vrsPoints,
        }))}
        round1={round1.map((match) => ({ teamAId: match.teamAId, teamBId: match.teamBId }))}
        realOdds={odds}
        initialPicks={mine?.picks ?? []}
        realMatches={bundle.matches.map((match) => ({
          round: match.round,
          teamAId: match.teamAId,
          teamBId: match.teamBId,
          format: match.format,
          winnerId: match.winnerId,
          scoreA: match.scoreA,
          scoreB: match.scoreB,
        }))}
      />
      )}
      <Rules />
    </div>
    </PicksFrame>
  );
}

function StageTabs({
  stages,
  currentId,
}: {
  stages: Array<{ id: string; slug: string; name: string; picksOpen: boolean }>;
  currentId: string;
}) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto">
      {stages.map((item) => (
        <Link
          key={item.id}
          href={`/picks?stage=${item.slug}`}
          className={cx(
            "shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold",
            item.id === currentId ? "border-amber-400/70 bg-amber-400 text-zinc-950" : "border-white/10 text-zinc-300",
          )}
        >
          {item.name}
          {item.picksOpen ? "" : " · locked"}
        </Link>
      ))}
    </div>
  );
}

function chooseStage<T extends { slug: string; isDemo: boolean; startsAt: Date; picksOpen: boolean }>(
  stages: T[],
  requested: string | undefined,
  preferDemo: boolean,
): T | null {
  if (requested) {
    const found = stages.find((stage) => stage.slug === requested);
    if (found) return found;
  }
  if (preferDemo) {
    const demo = stages.find((stage) => stage.isDemo);
    if (demo) return demo;
  }
  const open = stages.filter((stage) => !stage.isDemo && stage.picksOpen);
  const now = Date.now();
  const upcoming = open
    .filter((stage) => stage.startsAt.getTime() >= now)
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())[0];
  if (upcoming) return upcoming;
  return open[open.length - 1] ?? stages.filter((stage) => !stage.isDemo).at(-1) ?? stages[0] ?? null;
}

