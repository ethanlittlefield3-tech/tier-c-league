/**
 * Rarity tiers in the Garage (the commish's request, 2026-12-02): our own
 * names, from how hard a part is to earn. A part's tier is its badge's; the
 * starter kit is Stock, your rank emblem Pro, a season's decal Elite, and a
 * holiday event's part Event. A picture's label only: nothing depends on it.
 */
import type { Badge, Part } from '@tcl/engine';

export type Tier = 'stock' | 'street' | 'pro' | 'elite' | 'mythic' | 'event';

export const TIER_NAMES: Record<Tier, string> = {
  stock: 'Stock',
  street: 'Street',
  pro: 'Pro',
  elite: 'Elite',
  mythic: 'Mythic',
  event: 'Event',
};

/** Each badge's tier. A badge not listed is Pro. */
const BY_BADGE: Readonly<Record<string, Tier>> = {
  // Street: one good day, or one moment.
  touchGrass: 'street',
  firstBlood: 'street',
  designatedDriver: 'street',
  foundingMember: 'street',
  photoFinish: 'street',
  untouchable: 'street',
  airMail: 'street',
  comeback: 'street',
  happyHour: 'street',
  commish: 'street',
  // Pro: a good week, or a few of something.
  hatTrick: 'pro',
  cleanSheet: 'pro',
  scholar: 'pro',
  gymRat: 'pro',
  wildOne: 'pro',
  monkMode: 'pro',
  dryWeek: 'pro',
  earlyBird: 'pro',
  ghost: 'pro',
  blowout: 'pro',
  giantKiller: 'pro',
  demolisher: 'pro',
  clutch: 'pro',
  payback: 'pro',
  wheelSurvivor: 'pro',
  bustCollector: 'pro',
  teamPlayer: 'pro',
  dynamicDuo: 'pro',
  rumbleRoyale: 'pro',
  bountyHunter: 'pro',
  floorBreaker: 'pro',
  alleyCat: 'pro',
  // Elite: weeks running, or the best of a season.
  perfectWeek: 'elite',
  ironStreak: 'elite',
  tripleThreat: 'elite',
  recoveringAddict: 'elite',
  dryMonth: 'elite',
  winStreak: 'elite',
  rivalryKing: 'elite',
  trashTalker: 'elite',
  showOff: 'elite',
  fanFavorite: 'elite',
  prophet: 'elite',
  veteran: 'elite',
  mvpMagnet: 'elite',
  finalist: 'elite',
  brewmaster: 'elite',
  // Mythic: the hardest things in the game.
  century: 'mythic',
  sweep: 'mythic',
  grandChamp: 'mythic',
  champion: 'mythic',
  // Event: only on a holiday event's day.
  doubleTrouble: 'event',
  boneDry: 'event',
  clockedIn: 'event',
};

export const tierOfBadge = (id: string): Tier => BY_BADGE[id] ?? 'pro';

/** A part's tier: its badge's, or Stock for the starter kit, Pro for the rank emblem and Elite for a season's decal. */
export function tierOf(option: { part: Part; badge: Pick<Badge, 'id'> | null }): Tier {
  if (option.badge) return tierOfBadge(option.badge.id);
  if (option.part.slot === 'decal' && option.part.id === 'rank') return 'pro';
  if (option.part.slot === 'decal' && option.part.id.startsWith('season-')) return 'elite';
  return 'stock';
}
