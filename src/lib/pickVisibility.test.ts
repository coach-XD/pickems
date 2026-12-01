import { describe, expect, it } from "vitest";
import { bracketStatus, canChangePicks, canViewPicks } from "./pickVisibility";

describe("canViewPicks", () => {
  it("hides other players until the lock unless the stage is opened early", () => {
    expect(canViewPicks({ isOwner: false, isAdmin: false, slateLocked: false, showBeforeLock: false })).toBe(false);
    expect(canViewPicks({ isOwner: false, isAdmin: false, slateLocked: true, showBeforeLock: false })).toBe(true);
    expect(canViewPicks({ isOwner: false, isAdmin: false, slateLocked: false, showBeforeLock: true })).toBe(true);
  });

  it("always shows a player their own picks and lets an admin see everyone", () => {
    expect(canViewPicks({ isOwner: true, isAdmin: false, slateLocked: false, showBeforeLock: false })).toBe(true);
    expect(canViewPicks({ isOwner: false, isAdmin: true, slateLocked: false, showBeforeLock: false })).toBe(true);
  });

  it("keeps every submitted bracket visible when the host locks the stage", () => {
    expect(canViewPicks({ isOwner: false, isAdmin: false, slateLocked: false, showBeforeLock: false, picksOpen: false })).toBe(true);
    expect(canViewPicks({ isOwner: true, isAdmin: false, slateLocked: false, showBeforeLock: false, picksOpen: false })).toBe(true);
  });
});

describe("canChangePicks", () => {
  it("rejects edits when the host locks the stage, even before the slate lock", () => {
    expect(canChangePicks({ picksOpen: false, slateLocked: false })).toBe(false);
    expect(canChangePicks({ picksOpen: false, slateLocked: true })).toBe(false);
  });

  it("rejects edits after the one-hour lock and allows them only while picks are open", () => {
    expect(canChangePicks({ picksOpen: true, slateLocked: true })).toBe(false);
    expect(canChangePicks({ picksOpen: true, slateLocked: false })).toBe(true);
  });
});

describe("bracketStatus", () => {
  it("distinguishes an empty, partial, and finished bracket", () => {
    expect(bracketStatus(0, 8)).toBe("empty");
    expect(bracketStatus(3, 8)).toBe("partial");
    expect(bracketStatus(8, 8)).toBe("complete");
  });
});
