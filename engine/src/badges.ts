/**
 * Who has earned which badge (SCOPE.md, "Garage and achievements"). Pure:
 * the weekly job gathers a player's finished days and weeks, across every
 * season, and this decides. A badge, once earned, is kept: the job adds new
 * ones and never takes any away.
 *
 * Badges from features still to come (group play, predictions, rematches
 * and playoffs) are earned once their feature ships.
 */
import type { StreakMark } from './streaks.ts';

/** One finished day of a player's, in order. */
export interface BadgeDay {
  season: string;
  period: string;
  date: string;
  /** 0 for Monday through 6 for Sunday. */
  dayIndex: number;
  rest: boolean;
  /** Something was logged. */
  logged: boolean;
  /** For check-in streaks: in, out, or skipped (a blank rest day, a no-show covered by Rule One). */
  mark: StreakMark;
  noShow: boolean;
  ruleOne: boolean;
  perfect: boolean;
  /** Goals marked hit and standing. */
  hit: { mind: boolean; body: boolean; wildcard: boolean };
  screenMinutes: number | null;
  beers: number;
  total: number;
  aerial: boolean;
  /** Demolitions aimed at this day that Full Boost blocked. */
  blocked: number;
  /** First logged before 9 am that same day. */
  early: boolean;
  /** The holiday event the commish put on the day, if any: double, dry or pass. */
  event?: string | null;
}

/** One finished week of a player's, in order. */
export interface BadgeWeek {
  season: string;
  period: string;
  /** The opponent, or `null` against The House or in group play with no single opponent. */
  opponent: string | null;
  /** `none` in a Bounty or Alley week, which nobody wins or loses. */
  outcome: 'win' | 'draw' | 'loss' | 'none';
  /** Points minus the opponent's. */
  margin: number;
  /** Behind on points once Thursday locked. */
  trailedThursday: boolean;
  /** The opponent led the standings going into the week. */
  beatLeader: boolean;
  mvp: boolean;
  bust: boolean;
  /** This player's Demolitions that landed this week. */
  demolitionsLanded: number;
  /** Group-play badges this week earned (`groupFeats`). */
  feats?: string[];
}

/** The group-play badges, each earned by a feat in one settled week. */
export const GROUP_FEATS = ['rumbleRoyale', 'teamPlayer', 'dynamicDuo', 'bountyHunter', 'floorBreaker', 'alleyCat'] as const;

/**
 * Each player's group-play feats in one settled week (SCOPE.md, "Badges",
 * Group play). Everyone tied for the top earns it.
 * - Rumble Royale: the most points in the league in a Rumble week.
 * - Team Player and Dynamic Duo: the winning side of a Team Week or a 2v2.
 * - Bounty Hunter: the top contributor to a count target, hit or missed. A
 *   day target is kept or broken, so it has no top contributor.
 * - Floor Breaker: the most tiles broken in a Drop Shot week, at least one.
 * - Alley Cat: 1st in the Alley.
 */
export function groupFeats(week: {
  results: Record<string, { outcome: string; points: number; mode?: string; floor?: { tiles: number }; race?: { place: number } }>;
  group?: { mode: string; target?: { kind: string }; contributions?: Record<string, number> } | null;
}): Record<string, string[]> {
  const feats: Record<string, string[]> = {};
  const give = (player: string, feat: string) => (feats[player] ??= []).push(feat);
  const entries = Object.entries(week.results);
  const mode = week.group?.mode ?? entries.find(([, result]) => result.mode)?.[1].mode;
  const top = (value: (player: string) => number, floor = Number.NEGATIVE_INFINITY) => {
    const best = Math.max(...entries.map(([player]) => value(player)));
    return best >= floor ? entries.map(([player]) => player).filter((player) => value(player) === best) : [];
  };
  if (mode === 'rumble') for (const player of top((player) => week.results[player]!.points)) give(player, 'rumbleRoyale');
  if (mode === 'teamWeek' || mode === 'twoVTwo') {
    for (const [player, result] of entries) if (result.outcome === 'win') give(player, mode === 'teamWeek' ? 'teamPlayer' : 'dynamicDuo');
  }
  if (mode === 'bounty' && week.group?.target?.kind === 'hits') {
    const counted = week.group.contributions ?? {};
    for (const player of top((player) => counted[player] ?? 0, 1)) give(player, 'bountyHunter');
  }
  if (mode === 'dropShot') for (const player of top((player) => week.results[player]!.floor?.tiles ?? 0, 1)) give(player, 'floorBreaker');
  if (mode === 'alley') for (const [player, result] of entries) if (result.race?.place === 1) give(player, 'alleyCat');
  return feats;
}

export interface BadgeFacts {
  days: BadgeDay[];
  weeks: BadgeWeek[];
  /** Seasons whose regular weeks are all final, with this player's share of them. */
  finishedSeasons: { id: string; mostBeers: boolean }[];
  /** Seasons this player ran as commish, with at least one week final. */
  commishSeasons: number;
  tauntsSent: number;
  /** Each brag's reactions from others. */
  bragReactions: number[];
  reactionsReceived: number;
  daresCompleted: number;
  reachedGrandChamp: boolean;
  /** This season's playoffs: reached the final, and won the season (with no playoffs, the Season Points leader). */
  reachedFinal?: boolean;
  wonSeason?: boolean;
  /** Rematch challenges won this season. */
  rematchesWon?: number;
  /** Had the season's best predictions record, once the season is over. */
  bestPicker?: boolean;
}

/** The longest run of entries that pass, with `skip` entries neither counting nor breaking it. */
function longestRun<T>(items: readonly T[], test: (item: T) => boolean | 'skip'): number {
  let run = 0;
  let best = 0;
  for (const item of items) {
    const verdict = test(item);
    if (verdict === 'skip') continue;
    run = verdict ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** The days of each week, in order. */
function byWeek(days: readonly BadgeDay[]): BadgeDay[][] {
  const weeks = new Map<string, BadgeDay[]>();
  for (const day of days) {
    const key = `${day.season}/${day.period}`;
    weeks.set(key, [...(weeks.get(key) ?? []), day]);
  }
  return [...weeks.values()];
}

const LANES = ['mind', 'body', 'wildcard'] as const;

export function earnedBadges(facts: BadgeFacts): string[] {
  const earned = new Set<string>();
  const earn = (id: string, when: boolean) => {
    if (when) earned.add(id);
  };
  const { days, weeks } = facts;
  const fullWeeks = byWeek(days).filter((week) => week.length === 7);
  const goalDays = (week: BadgeDay[]) => week.filter((day) => !day.rest);
  const sixGoalDays = (week: BadgeDay[]) => goalDays(week).length === 6;

  // Streaks
  earn('hatTrick', longestRun(days, (day) => (day.rest ? 'skip' : day.perfect)) >= 3);
  earn(
    'perfectWeek',
    fullWeeks.some((week) => sixGoalDays(week) && goalDays(week).every((day) => day.perfect)),
  );
  const checkIns = longestRun(days, (day) => (day.mark === 'skip' ? 'skip' : day.mark === 'in'));
  earn('ironStreak', checkIns >= 30);
  earn('century', checkIns >= 100);
  earn('earlyBird', longestRun(days, (day) => day.early) >= 7);
  earn(
    'cleanSheet',
    fullWeeks.some((week) => week.every((day) => !day.noShow && !day.ruleOne && day.screenMinutes !== null)),
  );

  // Lanes
  const laneWeek = (lane: (typeof LANES)[number]) => fullWeeks.some((week) => sixGoalDays(week) && goalDays(week).every((day) => day.hit[lane]));
  earn('scholar', laneWeek('mind'));
  earn('gymRat', laneWeek('body'));
  earn('wildOne', laneWeek('wildcard'));
  earn('tripleThreat', longestRun(fullWeeks, (week) => LANES.every((lane) => week.filter((day) => day.hit[lane]).length >= 5)) >= 3);

  // Screen time
  earn('ghost', longestRun(days, (day) => day.screenMinutes !== null && day.screenMinutes < 60) >= 7);
  earn(
    'touchGrass',
    days.some((day) => day.screenMinutes !== null && day.screenMinutes < 30),
  );
  earn(
    'monkMode',
    days.some((day) => day.screenMinutes === 0),
  );
  const averages = fullWeeks.map((week) => {
    const logged = week.filter((day) => day.screenMinutes !== null).map((day) => day.screenMinutes!);
    return logged.length ? logged.reduce((sum, minutes) => sum + minutes, 0) / logged.length : null;
  });
  let falling = 0;
  for (let index = 1; index < averages.length; index += 1) {
    const [before, now] = [averages[index - 1], averages[index]];
    falling = before !== null && before !== undefined && now !== null && now !== undefined && now < before ? falling + 1 : 0;
    if (falling >= 3) earned.add('recoveringAddict');
  }

  // Beers: a dry week needs every day logged, or a week nobody logged would count.
  const dry = (week: BadgeDay[]) => week.every((day) => day.logged && day.beers === 0);
  earn('dryWeek', fullWeeks.some(dry));
  earn('dryMonth', longestRun(fullWeeks, dry) >= 4);
  earn(
    'designatedDriver',
    fullWeeks.some((week) => {
      const friday = week.find((day) => day.dayIndex === 4);
      const saturday = week.find((day) => day.dayIndex === 5);
      return Boolean(friday?.logged && saturday?.logged && friday.beers === 0 && saturday.beers === 0);
    }),
  );
  earn(
    'brewmaster',
    facts.finishedSeasons.some((season) => season.mostBeers),
  );
  earn(
    'happyHour',
    fullWeeks.some((week) => week.reduce((sum, day) => sum + day.beers, 0) >= 10),
  );

  // Matchups: 1v1 means against a player, not The House.
  const duels = weeks.filter((week) => week.opponent !== null);
  const wins = duels.filter((week) => week.outcome === 'win');
  earn('firstBlood', wins.length > 0);
  earn('winStreak', longestRun(duels, (week) => week.outcome === 'win') >= 4);
  earn(
    'sweep',
    facts.finishedSeasons.some((season) => {
      const theirs = duels.filter((week) => week.season === season.id);
      return theirs.length > 0 && theirs.every((week) => week.outcome === 'win');
    }),
  );
  earn(
    'comeback',
    wins.some((week) => week.trailedThursday),
  );
  earn(
    'blowout',
    wins.some((week) => week.margin >= 20),
  );
  earn(
    'photoFinish',
    wins.some((week) => week.margin === 1),
  );
  earn(
    'giantKiller',
    wins.some((week) => week.beatLeader),
  );
  const winsOver = new Map<string, number>();
  for (const week of wins) winsOver.set(week.opponent!, (winsOver.get(week.opponent!) ?? 0) + 1);
  earn(
    'rivalryKing',
    [...winsOver.values()].some((count) => count >= 5),
  );
  earn('payback', (facts.rematchesWon ?? 0) >= 1);
  earn('prophet', facts.bestPicker === true);

  // Group play: each from a feat in one week.
  for (const feat of GROUP_FEATS)
    earn(
      feat,
      weeks.some((week) => week.feats?.includes(feat)),
    );

  // Power-ups
  earn('demolisher', weeks.reduce((sum, week) => sum + week.demolitionsLanded, 0) >= 3);
  earn(
    'untouchable',
    days.some((day) => day.blocked > 0),
  );
  earn(
    'airMail',
    days.some((day) => day.aerial && day.total >= 10),
  );
  // Any week won counts here, The House's included.
  earn(
    'clutch',
    weeks.some((week) => week.outcome === 'win' && days.some((day) => day.season === week.season && day.period === week.period && day.ruleOne)),
  );

  // Social
  earn('trashTalker', facts.tauntsSent >= 50);
  earn('showOff', facts.bragReactions.filter((count) => count >= 3).length >= 10);
  earn('fanFavorite', facts.reactionsReceived >= 100);

  // Season and career
  const seasons = new Set(weeks.map((week) => week.season));
  earn('foundingMember', seasons.has('s1'));
  earn('veteran', seasons.size >= 3);
  const perSeason = (count: (week: BadgeWeek) => boolean) => [...seasons].some((season) => weeks.filter((week) => week.season === season && count(week)).length >= 3);
  earn(
    'mvpMagnet',
    perSeason((week) => week.mvp),
  );
  earn(
    'bustCollector',
    perSeason((week) => week.bust),
  );
  earn('wheelSurvivor', facts.daresCompleted >= 3);
  earn('grandChamp', facts.reachedGrandChamp);
  earn('finalist', facts.reachedFinal === true);
  earn('champion', facts.wonSeason === true);
  earn('commish', facts.commishSeasons > 0);

  // Holiday events: played on the day the commish made one.
  earn(
    'doubleTrouble',
    days.some((day) => day.event === 'double' && LANES.every((lane) => day.hit[lane])),
  );
  earn(
    'boneDry',
    days.some((day) => day.event === 'dry' && day.logged && day.beers === 0),
  );
  earn(
    'clockedIn',
    days.some((day) => day.event === 'pass' && day.logged),
  );

  return [...earned].sort();
}

/** How far a player is towards each badge still to earn that counts up: [have, need]. */
export type BadgeProgress = Record<string, [number, number]>;

/** The run of entries that pass at the end of the list, with `skip` entries neither counting nor breaking it. */
function runNow<T>(items: readonly T[], test: (item: T) => boolean | 'skip'): number {
  let run = 0;
  for (const item of items) {
    const verdict = test(item);
    if (verdict === 'skip') continue;
    run = verdict ? run + 1 : 0;
  }
  return run;
}

/**
 * Badge progress (the commish's request, 2026-12-02): for each badge a
 * player hasn't earned and that counts towards a number, how far along they
 * are now. Streaks count the run still going; a badge for one whole week
 * counts this week's days so far, and nothing once a day this week has
 * missed it; counting badges count what they have. A badge that is a single
 * moment (a win by exactly 1) has no progress, and neither does one earned.
 */
export function badgeProgress(facts: BadgeFacts): BadgeProgress {
  const earned = new Set(earnedBadges(facts));
  const out: BadgeProgress = {};
  const put = (id: string, have: number, need: number) => {
    if (!earned.has(id)) out[id] = [Math.max(0, Math.min(have, need)), need];
  };
  const { days, weeks } = facts;
  const all = byWeek(days);
  const fullWeeks = all.filter((week) => week.length === 7);
  // This week: the latest week while it is under way; a new one, with no days yet, once it is over.
  const latest = all.at(-1) ?? [];
  const thisWeek = latest.length < 7 ? latest : [];
  const soFar = (pass: (day: BadgeDay) => boolean, goalDaysOnly = false) => {
    const counted = goalDaysOnly ? thisWeek.filter((day) => !day.rest) : thisWeek;
    return counted.every(pass) ? counted.length : 0;
  };

  // Streaks
  put(
    'hatTrick',
    runNow(days, (day) => (day.rest ? 'skip' : day.perfect)),
    3,
  );
  put(
    'perfectWeek',
    soFar((day) => day.perfect, true),
    6,
  );
  const checkIns = runNow(days, (day) => (day.mark === 'skip' ? 'skip' : day.mark === 'in'));
  put('ironStreak', checkIns, 30);
  put('century', checkIns, 100);
  put(
    'earlyBird',
    runNow(days, (day) => day.early),
    7,
  );
  put(
    'cleanSheet',
    soFar((day) => !day.noShow && !day.ruleOne && day.screenMinutes !== null),
    7,
  );

  // Lanes
  put(
    'scholar',
    soFar((day) => day.hit.mind, true),
    6,
  );
  put(
    'gymRat',
    soFar((day) => day.hit.body, true),
    6,
  );
  put(
    'wildOne',
    soFar((day) => day.hit.wildcard, true),
    6,
  );
  put(
    'tripleThreat',
    runNow(fullWeeks, (week) => LANES.every((lane) => week.filter((day) => day.hit[lane]).length >= 5)),
    3,
  );

  // Screen time
  put(
    'ghost',
    runNow(days, (day) => day.screenMinutes !== null && day.screenMinutes < 60),
    7,
  );

  // Beers
  const dry = (week: BadgeDay[]) => week.every((day) => day.logged && day.beers === 0);
  put(
    'dryWeek',
    soFar((day) => day.logged && day.beers === 0),
    7,
  );
  put('dryMonth', runNow(fullWeeks, dry), 4);

  // Matchups
  const duels = weeks.filter((week) => week.opponent !== null);
  put(
    'winStreak',
    runNow(duels, (week) => week.outcome === 'win'),
    4,
  );
  const winsOver = new Map<string, number>();
  for (const week of duels) if (week.outcome === 'win') winsOver.set(week.opponent!, (winsOver.get(week.opponent!) ?? 0) + 1);
  put('rivalryKing', Math.max(0, ...winsOver.values()), 5);

  // Power-ups
  put(
    'demolisher',
    weeks.reduce((sum, week) => sum + week.demolitionsLanded, 0),
    3,
  );

  // Social
  put('trashTalker', facts.tauntsSent, 50);
  put('showOff', facts.bragReactions.filter((count) => count >= 3).length, 10);
  put('fanFavorite', facts.reactionsReceived, 100);

  // Season and career
  const seasons = new Set(weeks.map((week) => week.season));
  put('veteran', seasons.size, 3);
  const mvps = [...seasons].map((season) => weeks.filter((week) => week.season === season && week.mvp).length);
  put('mvpMagnet', Math.max(0, ...mvps), 3);
  put('wheelSurvivor', facts.daresCompleted, 3);
  return out;
}
