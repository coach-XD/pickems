import { describe, expect, it } from "vitest";
import { FUTURE_STAGES } from "@/db/futureStages";
import { picksFromPlayoff, projectPlayoff, scorePlayoff } from "./playoff";
import { PLAYOFF_SCORING } from "./scoringConfig";

const teams = Array.from({ length: 8 }, (_, index) => ({ teamId: String(index + 1), seed: index + 1 }));

describe("playoff bracket", () => {
  it("seeds quarterfinals 1-8, 4-5, 2-7, 3-6", () => {
    const { ready, matches } = projectPlayoff({ teams, picks: [] });
    expect(ready).toBe(true);
    expect(matches.filter((match) => match.round === 1).map((match) => `${match.teamAId}-${match.teamBId}`)).toEqual([
      "1-8",
      "4-5",
      "2-7",
      "3-6",
    ]);
    expect(matches.filter((match) => match.round === 2).every((match) => match.teamAId == null)).toBe(true);
  });

  it("feeds semifinals and the final from the winners the player clicked", () => {
    const first = projectPlayoff({ teams, picks: [] });
    const qf = picksFromPlayoff(
      first.matches.filter((match) => match.round === 1).map((match) => ({ ...match, winnerId: match.teamAId })),
    );
    const withSemis = projectPlayoff({ teams, picks: qf });
    expect(withSemis.matches.filter((match) => match.round === 2).map((match) => `${match.teamAId}-${match.teamBId}`)).toEqual([
      "1-4",
      "2-3",
    ]);
    const sf = picksFromPlayoff(
      withSemis.matches.filter((match) => match.round === 2).map((match) => ({ ...match, winnerId: match.teamAId })),
    );
    const full = projectPlayoff({ teams, picks: [...qf, ...sf] });
    expect(full.matches.find((match) => match.round === 3)).toMatchObject({ teamAId: "1", teamBId: "2", format: "bo3" });
    const bo5 = projectPlayoff({ teams, picks: [...qf, ...sf], finalFormat: "bo5" });
    expect(bo5.matches.find((match) => match.round === 3)?.format).toBe("bo5");
  });

  it("scores a slot when its winner matches, using the playoff weights", () => {
    const picks = [
      { round: 1, teamAId: "1", teamBId: "8", winnerId: "1", scoreA: null, scoreB: null },
      { round: 1, teamAId: "4", teamBId: "5", winnerId: "5", scoreA: null, scoreB: null },
      { round: 2, teamAId: "1", teamBId: "5", winnerId: "1", scoreA: null, scoreB: null },
      { round: 3, teamAId: "1", teamBId: "2", winnerId: "1", scoreA: null, scoreB: null },
    ];
    const scored = scorePlayoff({
      teams,
      picks,
      realMatches: [
        { teamAId: "8", teamBId: "1", winnerId: "1" },
        { teamAId: "1", teamBId: "5", winnerId: "1" },
        { teamAId: "1", teamBId: "2", winnerId: "2" },
        { teamAId: "9", teamBId: "10", winnerId: "9" },
      ],
    });
    expect(scored.matchPoints).toBe(PLAYOFF_SCORING.quarterfinal + PLAYOFF_SCORING.semifinal);
    expect(scored.mapPoints).toBe(0);
    expect(scored.placementPoints).toBe(0);
  });

  it("pays the quarterfinal and semifinal when the picked team won that slot against someone else", () => {
    const field = [
      { teamId: "g2", seed: 1 },
      { teamId: "spirit", seed: 2 },
      { teamId: "mouz", seed: 3 },
      { teamId: "fut", seed: 4 },
      { teamId: "navi", seed: 5 },
      { teamId: "vita", seed: 6 },
      { teamId: "heroic", seed: 7 },
      { teamId: "nip", seed: 8 },
    ];
    const pick = (round: number, teamAId: string, teamBId: string, winnerId: string) => ({
      round,
      teamAId,
      teamBId,
      winnerId,
      scoreA: 2,
      scoreB: 0,
    });
    const picks = [
      pick(1, "g2", "nip", "g2"),
      pick(1, "fut", "navi", "fut"),
      pick(2, "g2", "fut", "fut"),
    ];
    const scored = scorePlayoff({
      teams: field,
      picks,
      realMatches: [
        { teamAId: "g2", teamBId: "nip", winnerId: "nip" },
        { teamAId: "fut", teamBId: "navi", winnerId: "fut" },
        { teamAId: "fut", teamBId: "nip", winnerId: "fut" },
      ],
    });
    expect(scored.matchPoints).toBe(PLAYOFF_SCORING.quarterfinal + PLAYOFF_SCORING.semifinal);
    expect(scored.mapPoints).toBe(0);
  });

  it("pays the champion when that team won the final against a different opponent", () => {
    const field = [
      { teamId: "g2", seed: 1 },
      { teamId: "spirit", seed: 2 },
      { teamId: "mouz", seed: 3 },
      { teamId: "fut", seed: 4 },
      { teamId: "navi", seed: 5 },
      { teamId: "vita", seed: 6 },
      { teamId: "heroic", seed: 7 },
      { teamId: "nip", seed: 8 },
    ];
    const pick = (round: number, teamAId: string, teamBId: string, winnerId: string) => ({
      round,
      teamAId,
      teamBId,
      winnerId,
      scoreA: null,
      scoreB: null,
    });
    const picks = [
      pick(1, "g2", "nip", "g2"),
      pick(1, "fut", "navi", "fut"),
      pick(1, "spirit", "heroic", "heroic"),
      pick(1, "mouz", "vita", "mouz"),
      pick(2, "g2", "fut", "fut"),
      pick(2, "heroic", "mouz", "mouz"),
      pick(3, "fut", "mouz", "fut"),
    ];
    const scored = scorePlayoff({
      teams: field,
      picks,
      realMatches: [
        { teamAId: "nip", teamBId: "g2", winnerId: "nip" },
        { teamAId: "navi", teamBId: "fut", winnerId: "fut" },
        { teamAId: "spirit", teamBId: "heroic", winnerId: "spirit" },
        { teamAId: "mouz", teamBId: "vita", winnerId: "vita" },
        { teamAId: "fut", teamBId: "nip", winnerId: "fut" },
        { teamAId: "spirit", teamBId: "vita", winnerId: "spirit" },
        { teamAId: "fut", teamBId: "spirit", winnerId: "fut" },
      ],
    });
    expect(scored.matchPoints).toBe(PLAYOFF_SCORING.quarterfinal + PLAYOFF_SCORING.semifinal + PLAYOFF_SCORING.champion);
  });

  it("keeps later stages closed with no teams", () => {
    expect(FUTURE_STAGES.map((stage) => [stage.slug, stage.picksOpen, stage.kind])).toEqual([
      ["stage-2", false, "swiss"],
      ["stage-3", false, "swiss"],
      ["playoffs", false, "playoff"],
    ]);
  });
});
