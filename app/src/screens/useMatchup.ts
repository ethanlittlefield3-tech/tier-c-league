/**
 * Both sides of this week's matchup, live: the season, today's calendar day,
 * the week, your opponent, and both players' weeks scored by the engine.
 * Game Day works it out once, here, and hands it to every part of the
 * screen (the commish's request, 2026-11-28).
 */
import type { CarParts } from '../art/car/draw.ts';
import { isPairedMode, receiptFixes, rumbleWeek, standInsFor, withStandIns, type Lane, type ReceiptSquare, type StoredReceipt, type WeekInput } from '@tcl/engine';
import { rumbleDraws, useRumble } from './useRumble.ts';
import { useWeekBoard, type BoardWeekDoc } from './useWeekBoard.ts';
import { useDoc, usePeek, useWhere } from '../data/hooks.ts';
import type { Me } from '../data/identity.ts';
import type { CalDay } from '../today/kit.ts';
import { seasonDates, type DayEntry } from '../today/model.ts';
import { playerWeek, type KitPlay } from '../today/week.ts';
import { playSeasonOf } from '../practice/play.ts';

/** A weekly goal as it is saved (ruling R64). */
export interface WeeklyGoalDoc {
  player: string;
  period: string;
  monday: string;
  sunday: string;
  text: string;
  done: boolean;
}

interface SeasonDoc {
  par: number;
  timeZone: string;
  kickoff: string;
}

type Change = { date: string; amount: number; void: ReceiptSquare | null };

/** A calendar day with the times a receipt's deadline is worked out from. */
export type ReceiptDay = CalDay & { sixPm: number; end: number; nextEnd: number };
type Logged = DayEntry & { date: string };

export function useMatchup(me: Me, now: number) {
  const leaguePath = `leagues/${me.league}`;
  const league = useDoc<{ season?: string | null }>(leaguePath);
  // The practice week while one is on (the commish's request, 2026-11-28).
  const seasonId = playSeasonOf(league.data);
  const seasonPath = seasonId ? `${leaguePath}/seasons/${seasonId}` : null;
  const season = useDoc<SeasonDoc>(seasonPath);
  const dates = season.data ? seasonDates(now, season.data) : null;
  const todayCal = useDoc<ReceiptDay>(seasonPath && dates ? `${seasonPath}/calendar/${dates.today}` : null);
  const yesterdayCal = useDoc<ReceiptDay>(seasonPath && dates ? `${seasonPath}/calendar/${dates.yesterday}` : null);
  const period = todayCal.data?.period ?? null;
  const week = useWhere<CalDay>(seasonPath ? `${seasonPath}/calendar` : null, 'period', period);
  const weekDoc = useDoc<BoardWeekDoc & { targets?: Record<string, string[]> }>(seasonPath && period ? `${seasonPath}/weeks/${period}` : null);
  const mode = weekDoc.data?.mode ?? 'regular';
  const targets = weekDoc.data?.targets?.[me.player] ?? [];
  // Only a 1v1 week (regular, Rumble or Drop Shot) has one opponent; Team Week and 2v2 aim at a side.
  const opponentId = isPairedMode(mode) ? (targets.find((target) => target !== 'HOUSE') ?? null) : null;
  const profile = useDoc<{ displayName?: string; car?: Partial<CarParts>; stickers?: Partial<Record<string, { until?: unknown }>>; rankHistory?: { points: number }[] }>(opponentId ? `${leaguePath}/players/${opponentId}` : null);
  const roster = useDoc<{ goals?: Partial<Record<Lane, { text?: string }>> }>(seasonPath && opponentId ? `${seasonPath}/roster/${opponentId}` : null);

  const myDays = useWhere<Logged>(seasonPath ? `${seasonPath}/days` : null, 'player', me.player);
  const myKit = useWhere<KitPlay>(seasonPath ? `${seasonPath}/kit` : null, 'player', me.player);
  const myChanges = useWhere<Change>(seasonPath ? `${seasonPath}/adjustments` : null, 'player', me.player);
  const theirDays = useWhere<Logged>(seasonPath ? `${seasonPath}/days` : null, 'player', opponentId);
  const theirKit = useWhere<KitPlay>(seasonPath ? `${seasonPath}/kit` : null, 'player', opponentId);
  const theirChanges = useWhere<Change>(seasonPath ? `${seasonPath}/adjustments` : null, 'player', opponentId);
  // Receipts count like the commish's fixes once answered by backing down, or failed.
  const myReceipts = useWhere<StoredReceipt>(seasonPath ? `${seasonPath}/receipts` : null, 'target', me.player);
  const theirReceipts = useWhere<StoredReceipt>(seasonPath ? `${seasonPath}/receipts` : null, 'target', opponentId);
  const myRequests = useWhere<StoredReceipt & { slot: string; target: string }>(seasonPath ? `${seasonPath}/receipts` : null, 'by', me.player);
  const mySealed = useWhere<{ period: string; target: string; date: string; lane: Lane; kind?: string }>(seasonPath ? `${seasonPath}/sealed` : null, 'player', me.player);
  // Each side's weekly goal (ruling R64): ticked done, +2 to the week.
  const myGoal = useDoc<WeeklyGoalDoc>(seasonPath && period ? `${seasonPath}/weekly/${me.player}_${period}` : null);
  const theirGoal = useDoc<WeeklyGoalDoc>(seasonPath && period && opponentId ? `${seasonPath}/weekly/${opponentId}_${period}` : null);
  // Rumble: each day's items, and the Boots revealed so far.
  const rumble = useRumble({ seasonPath, active: mode === 'rumble', days: week.docs.map((found) => found.data), me: me.player, opponent: opponentId, now });
  const lockedSoFar = week.docs.filter((found) => now >= found.data.lock).length;
  const onMe = usePeek<{ target: string; date: string; lane: Lane }>(seasonPath && period && opponentId ? `${seasonPath}/sealed/${period}_${opponentId}_demolition` : null, lockedSoFar);

  const loading = league.loading || season.loading || (seasonPath !== null && todayCal.loading) || week.loading || weekDoc.loading;
  const days = week.docs.map((found) => found.data);
  const logsOf = (docs: { data: Logged }[]) => Object.fromEntries(docs.map((found) => [found.data.date, found.data]));
  const mine = mySealed.docs.map((found) => found.data).find((play) => play.kind !== 'boot' && play.period === period && play.target === opponentId) ?? null;

  const myInput: WeekInput | null =
    season.data && days.length > 0
      ? {
          par: season.data.par,
          days,
          logs: logsOf(myDays.docs),
          kit: myKit.docs.map((found) => found.data),
          // A 1v1 opponent's Demolition shows from the noon it unseals; in group play, once the weekly job reveals it.
          demolitionsOn: isPairedMode(mode)
            ? onMe && onMe.target === me.player
              ? [{ date: onMe.date, lane: onMe.lane }]
              : []
            : (weekDoc.data?.reveals ?? []).filter((hit) => hit.target === me.player).map((hit) => ({ date: hit.date, lane: hit.lane })),
          adjustments: [
            ...myChanges.docs.map((found) => found.data),
            ...receiptFixes(
              myReceipts.docs.map((found) => found.data),
              now,
            ),
          ],
          now,
          timeZone: season.data.timeZone,
          today: dates?.today,
          weekly: myGoal.data ? { done: myGoal.data.done === true } : null,
        }
      : null;
  const theirInput: WeekInput | null =
    season.data && days.length > 0 && opponentId
      ? {
          par: season.data.par,
          days,
          logs: logsOf(theirDays.docs),
          kit: theirKit.docs.map((found) => found.data),
          demolitionsOn: mine ? [{ date: mine.date, lane: mine.lane }] : [],
          adjustments: [
            ...theirChanges.docs.map((found) => found.data),
            ...receiptFixes(
              theirReceipts.docs.map((found) => found.data),
              now,
            ),
          ],
          now,
          timeZone: season.data.timeZone,
          today: dates?.today,
          weekly: theirGoal.data ? { done: theirGoal.data.done === true } : null,
        }
      : null;
  // In Rumble both weeks are scored together, with the items played.
  const myBoots = mySealed.docs
    .map((found) => found.data)
    .filter((play) => play.kind === 'boot' && play.lane)
    .map((play) => ({ date: play.date, lane: play.lane }));
  const rumbled =
    mode === 'rumble' && myInput && theirInput && opponentId
      ? rumbleWeek(
          myInput,
          theirInput,
          rumbleDraws(
            rumble,
            me.player,
            opponentId,
            myBoots,
            days.map((each) => each.date),
          ),
        )
      : null;
  // Anyone added after the week started (ruling R45) scores The House's points on the days before, from everyone's days.
  const joined = weekDoc.data?.joined ?? null;
  const standingIn = !!joined && (me.player in joined || (opponentId !== null && opponentId in joined));
  const board = useWeekBoard({ seasonPath: standingIn ? seasonPath : null, leaguePath, week: weekDoc.data ?? null, days, par: season.data?.par ?? 3, now, timeZone: season.data?.timeZone ?? 'America/New_York', today: dates?.today });
  const stood = <W extends ReturnType<typeof playerWeek>>(player: string | null, week: W | null) =>
    week && player && standingIn ? withStandIns(week, standInsFor({ player, weeks: board.weeks, joined, days, pairs: weekDoc.data?.pairs ?? [] })) : week;
  const myWeek = stood(me.player, rumbled?.a ?? (myInput ? playerWeek(myInput) : null));
  const theirWeek = stood(opponentId, rumbled?.b ?? (theirInput ? playerWeek(theirInput) : null));

  // Everything the two scores are worked out from has loaded: the lead-change flash waits for this, so a slow load never fakes one.
  const ready =
    !loading && ![myDays, myKit, myChanges, theirDays, theirKit, theirChanges, myReceipts, theirReceipts, mySealed].some((each) => each.loading) && !profile.loading && !myGoal.loading && !theirGoal.loading && (!standingIn || !board.loading);
  return {
    loading,
    ready,
    seasonId,
    seasonPath,
    season: season.data,
    dates,
    today: todayCal.data,
    /** This week's mode, and its week document. */
    mode,
    /** Rumble: each day's items, by `{date}_{player}`. */
    rumbleItems: rumble.items,
    weekDoc: weekDoc.data,
    /** This week's calendar days. */
    days,
    opponent: opponentId
      ? {
          id: opponentId,
          name: profile.data?.displayName ?? 'Your opponent',
          car: profile.data?.car ?? null,
          stickers: profile.data?.stickers ?? null,
          goals: roster.data?.goals ?? {},
          kit: theirKit.docs.map((found) => found.data),
          rankHistory: profile.data?.rankHistory ?? null,
          /** Where they put this week's rest day, if they moved it. */
          rest: theirKit.docs.map((found) => found.data).find((play) => play.item === 'rest' && play.period === period)?.date ?? null,
          log: dates ? (theirDays.docs.find((found) => found.data.date === dates.today)?.data ?? null) : null,
        }
      : null,
    vsHouse: targets.includes('HOUSE'),
    myWeek,
    theirWeek,
    /** Your Boots in Rumble, once revealed to you. */
    myBoots,
    /** Whether this week was scored with Rumble's items. */
    rumbled: rumbled !== null,
    /** Your own sealed Demolition on them this week, which only you can see. */
    myDemolition: mine,
    /** Each side's weekly goal this week (ruling R64), as saved. */
    myGoal: myGoal.data,
    theirGoal: theirGoal.data,
    /** Days still open to receipts: today, and yesterday until it locks at noon. */
    receiptDays: [todayCal.data, yesterdayCal.data].filter((day): day is ReceiptDay => day !== null && now >= day.start && now < day.lock),
    theirLogs: logsOf(theirDays.docs),
    theirReceipts: theirReceipts.docs,
    myRequests: myRequests.docs,
  };
}
