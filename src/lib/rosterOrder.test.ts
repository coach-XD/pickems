import { describe, expect, it } from "vitest";
import { orderRoster, playoffRankLabel } from "./rosterOrder";

const playoff = [
  { name: "G2", seed: 1, worldRank: 9, vrsPoints: 1749 },
  { name: "NiP", seed: 8, worldRank: 13, vrsPoints: 1638 },
  { name: "FURIA", seed: 3, worldRank: 1, vrsPoints: 1970 },
  { name: "Vitality", seed: 4, worldRank: 3, vrsPoints: 1889 },
  { name: "Spirit", seed: 5, worldRank: 4, vrsPoints: 1885 },
  { name: "FUT", seed: 6, worldRank: 5, vrsPoints: 1831 },
  { name: "NaVi", seed: 2, worldRank: 6, vrsPoints: 1802 },
  { name: "1win", seed: 7, worldRank: 10, vrsPoints: 1734 },
];

describe("playoff sidebar order", () => {
  it("sorts playoff cards by points, with blank points last and seed as the tiebreak", () => {
    const withBlank = [...playoff, { name: "Open", seed: 9, worldRank: null, vrsPoints: null }];
    expect(orderRoster(withBlank, "playoff").map((team) => team.name)).toEqual([
      "FURIA",
      "Vitality",
      "Spirit",
      "FUT",
      "NaVi",
      "G2",
      "1win",
      "NiP",
      "Open",
    ]);
    const tied = [
      { name: "Later", seed: 4, worldRank: 2, vrsPoints: 1800 },
      { name: "Earlier", seed: 2, worldRank: 2, vrsPoints: 1800 },
    ];
    expect(orderRoster(tied, "playoff").map((team) => team.name)).toEqual(["Earlier", "Later"]);
  });

  it("leaves a Swiss roster in seed order", () => {
    expect(orderRoster(playoff, "swiss")).toBe(playoff);
  });

  it("labels a playoff card with its list position, Valve rank, and points", () => {
    const [furia] = orderRoster(playoff, "playoff");
    expect(playoffRankLabel(1, furia)).toBe("#1 · Valve #1 · 1970 pts");
    expect(playoffRankLabel(8, playoff[1])).toBe("#8 · Valve #13 · 1638 pts");
  });
});
