export function canViewPicks(input: {
  isOwner: boolean;
  isAdmin: boolean;
  slateLocked: boolean;
  showBeforeLock: boolean;
  /** When the host locks a stage, submitted brackets stay visible. */
  picksOpen?: boolean;
}): boolean {
  if (input.isOwner || input.isAdmin) return true;
  if (input.picksOpen === false) return true;
  return input.slateLocked || input.showBeforeLock;
}

/** Host lock and the one-hour slate lock both stop edits. */
export function canChangePicks(input: { picksOpen: boolean; slateLocked: boolean }): boolean {
  return input.picksOpen && !input.slateLocked;
}

export function bracketStatus(winnerCount: number, matchCount: number): "empty" | "partial" | "complete" {
  if (matchCount === 0 || winnerCount === 0) return "empty";
  if (winnerCount >= matchCount) return "complete";
  return "partial";
}
