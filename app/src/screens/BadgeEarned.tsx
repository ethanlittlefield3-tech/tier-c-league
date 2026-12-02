import { useEffect, useRef, useState } from 'preact/hooks';
import { BADGES, type Badge } from '@tcl/engine';
import { BackdropArt } from '../art/car/BackdropArt.tsx';
import { backdropOf } from '../art/car/backdrops.ts';
import { CarArt } from '../art/car/CarArt.tsx';
import { BurstIcon } from '../art/car/GoalExplosion.tsx';
import '../art/car/backdrops.css';
import type { CarParts } from '../art/car/draw.ts';
import { Swatch } from '../art/car/Swatch.tsx';
import { TIER_NAMES, tierOfBadge } from '../garage/rarity.ts';
import { recall, remember } from '../storage.ts';
import './badge-earned.css';

/** The badges this phone has shown, so each one plays its scene once. */
const seenKey = (league: string, player: string) => `tcl.badges.${league}.${player}`;

function seenOn(league: string, player: string): string[] | null {
  try {
    const kept = recall(seenKey(league, player));
    return kept === null ? null : (JSON.parse(kept) as string[]);
  } catch {
    return null;
  }
}

/**
 * Whether to play the badge-earned scene (the commish's request, 2026-12-02):
 * decided once, as the app opens, from the badges then (`undefined` while
 * they load). It plays for badges this phone hasn't shown; a phone's first
 * look just notes what you have, so a new phone never replays old badges.
 */
export function useBadgeScene(league: string, player: string, badges: Record<string, unknown> | undefined): { badges: Badge[]; done: () => void } | null {
  const [fresh, setFresh] = useState<Badge[] | null>(null);
  const decided = useRef(false);
  useEffect(() => {
    if (decided.current || badges === undefined) return;
    decided.current = true;
    const have = Object.keys(badges);
    const seen = seenOn(league, player);
    if (seen === null) {
      remember(seenKey(league, player), JSON.stringify(have));
      return;
    }
    const news = BADGES.filter((badge) => have.includes(badge.id) && !seen.includes(badge.id));
    if (news.length) setFresh(news);
    else remember(seenKey(league, player), JSON.stringify(have));
  }, [badges]);
  if (!fresh) return null;
  return {
    badges: fresh,
    done: () => {
      remember(seenKey(league, player), JSON.stringify([...new Set([...(seenOn(league, player) ?? []), ...fresh.map((badge) => badge.id)])]));
      setFresh(null);
    },
  };
}

/**
 * The badge-earned scene: the medal drops in and shines, the badge's name and
 * how you earned it, then the part it unlocks, which flies off to the Garage
 * tab. One badge at a time; a tap moves on. With Reduce Motion, nothing moves.
 */
export function BadgeEarned(props: { badges: Badge[]; car?: Partial<CarParts> | null; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const badge = props.badges[at]!;
  const last = at === props.badges.length - 1;
  const part = badge.unlocks[0]!;
  const tier = tierOfBadge(badge.id);
  const next = () => (last ? props.onDone() : setAt(at + 1));
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, [at]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') props.onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const art =
    part.slot === 'paint' || part.slot === 'paint2' ? (
      <Swatch paint={part.id} />
    ) : part.slot === 'explosion' ? (
      <BurstIcon kind={part.id} />
    ) : part.slot === 'backdrop' ? (
      <span class="backdrop" data-backdrop={backdropOf(part.id)}>
        <BackdropArt kind={backdropOf(part.id)} />
      </span>
    ) : (
      <CarArt parts={{ ...(props.car ?? {}), [part.slot]: part.id }} bare={part.slot !== 'boost' && part.slot !== 'trail'} />
    );
  return (
    <div class="earned" role="dialog" aria-modal="true" aria-labelledby="earned-title" data-tier={tier} data-shame={badge.shame === true} key={badge.id} onClick={next}>
      <p class="earned-kick">{badge.shame ? 'Shame badge earned' : 'Badge earned'}</p>
      <div class="earned-medal" aria-hidden="true">
        <span class="earned-rays" />
        <svg viewBox="0 0 100 100">
          <polygon class="earned-medal-rim" points="50,4 90,27 90,73 50,96 10,73 10,27" />
          <polygon class="earned-medal-face" points="50,14 81,32 81,68 50,86 19,68 19,32" />
          <path class="earned-medal-mark" d="M50 30 L56 44 L71 45 L59 54 L63 69 L50 61 L37 69 L41 54 L29 45 L44 44 Z" />
        </svg>
        <span class="earned-shine" />
      </div>
      <h1 id="earned-title" class="earned-name">
        {badge.name}
      </h1>
      <p class="earned-how">{badge.how}.</p>
      <div class="earned-part">
        <span class="earned-part-label">
          Unlocks · <span class="earned-tier">{TIER_NAMES[tier]}</span>
        </span>
        <span class="earned-part-art" aria-hidden="true">
          {art}
        </span>
        <strong>{part.name}</strong>
        <span class="earned-fly" aria-hidden="true">
          {art}
        </span>
      </div>
      <p class="earned-where">In your Garage now</p>
      <button ref={button} type="button" class="btn earned-btn" onClick={(event) => (event.stopPropagation(), next())}>
        {last ? 'Carry on' : `Next badge (${at + 2} of ${props.badges.length})`}
      </button>
    </div>
  );
}
