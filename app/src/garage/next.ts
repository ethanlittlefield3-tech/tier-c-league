/**
 * Next unlock (the commish's request, 2026-12-02): the badge you are closest
 * to earning and the part it brings, pinned at the top of the Garage. The
 * weekly job keeps each player's progress on their profile (`badgeProgress`).
 */
import { BADGES, type Badge, type Part } from '@tcl/engine';

export interface NextUnlock {
  badge: Badge;
  part: Part;
  /** [have, need], or `null` for a badge with no count to show. */
  progress: [number, number] | null;
}

/** The badge you are closest to, by share of the way there; with no progress yet, the first one you don't have. */
export function nextUnlock(input: { earned: Readonly<Record<string, unknown>>; progress: Readonly<Record<string, readonly [number, number] | number[]>> }): NextUnlock | null {
  const open = BADGES.filter((badge) => input.earned[badge.id] === undefined && badge.unlocks.length > 0);
  const counted = open
    .map((badge) => ({ badge, progress: input.progress[badge.id] as [number, number] | undefined }))
    .filter((each): each is { badge: Badge; progress: [number, number] } => Array.isArray(each.progress) && each.progress[1] > 0 && each.progress[0] > 0 && each.progress[0] < each.progress[1]);
  const closest = counted.sort((a, b) => b.progress[0] / b.progress[1] - a.progress[0] / a.progress[1])[0];
  if (closest) return { badge: closest.badge, part: closest.badge.unlocks[0]!, progress: closest.progress };
  const first = open[0];
  return first ? { badge: first, part: first.unlocks[0]!, progress: null } : null;
}
