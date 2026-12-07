type RankedTeam = {
  seed: number;
  worldRank: number | null;
  vrsPoints: number | null;
};

/** Playoff sidebar order. Swiss stages keep the seed order they were given. */
export function orderRoster<T extends RankedTeam>(teams: T[], kind: string): T[] {
  if (kind !== "playoff") return teams;
  return [...teams].sort((a, b) => {
    if (a.vrsPoints == null && b.vrsPoints == null) return a.seed - b.seed;
    if (a.vrsPoints == null) return 1;
    if (b.vrsPoints == null) return -1;
    if (a.vrsPoints !== b.vrsPoints) return b.vrsPoints - a.vrsPoints;
    return a.seed - b.seed;
  });
}

/** Position in the points list, then the Valve rank and points. */
export function playoffRankLabel(position: number, team: RankedTeam): string {
  const parts = [`#${position}`];
  if (team.worldRank != null) parts.push(`Valve #${team.worldRank}`);
  if (team.vrsPoints != null) parts.push(`${team.vrsPoints} pts`);
  return parts.join(" · ");
}
