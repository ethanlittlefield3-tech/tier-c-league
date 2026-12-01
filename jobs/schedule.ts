/**
 * Builds each league's schedule once its draft is done: every regular week
 * with its matchups, and then the season goes active.
 *
 *   On GitHub:  every hour, before the season calendar (Actions, "Keep the season calendar"), and by hand
 *   Locally:    FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node jobs/schedule.ts
 *
 * Safe to run any number of times: the weeks and the season's move to active
 * are one save, and an active season is left alone. LEAGUE_ID limits it to
 * one league. Logs are public, so it logs counts and IDs only.
 *
 * Then, in an active season, anyone who joined after the schedule was made
 * (mid-draft, or mid-season) is folded into every week that hasn't started,
 * in every mode (ruling R44, jobs/lib/fold-in.ts), and into the week under
 * way, from now (ruling R45).
 */
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { randomInt } from 'node:crypto';
import { addDays } from '../engine/src/calendar.ts';
import { RUMBLE_ITEMS } from '../engine/src/rumble.ts';
import { connect } from './admin.ts';
import { anyMissing, foldIn, type FoldWeek } from './lib/fold-in.ts';
import { scheduleDocs, type DraftState, type ScheduleResult } from './lib/schedule-docs.ts';

const { app, emulator } = connect();
const db = getFirestore(app);

const only = process.env.LEAGUE_ID?.trim();
const leagues = only ? [await db.collection('leagues').doc(only).get()] : (await db.collection('leagues').get()).docs;
let built = 0;

for (const league of leagues) {
  const seasonId = league.get('season');
  if (!league.exists || typeof seasonId !== 'string') continue;
  const seasonRef = league.ref.collection('seasons').doc(seasonId);

  // Read and write together, so a draft that changes meanwhile is read again.
  const result = await db.runTransaction<ScheduleResult | null>(async (tx) => {
    const season = await tx.get(seasonRef);
    if (!season.exists) return null;
    const draft = await tx.get(seasonRef.collection('draft').doc('state'));
    // The group-play vote, counted here, where no phone can change it.
    const votes = await tx.get(seasonRef.collection('votes').where('kind', '==', 'modes'));
    const rankings = Object.fromEntries(votes.docs.map((vote) => [String(vote.get('voter')), vote.get('ranking')]));
    const plan = scheduleDocs({
      status: season.get('status'),
      regularWeeks: season.get('regularWeeks'),
      draft: draft.exists ? (draft.data() as DraftState) : null,
      groupWeeks: season.get('groupWeeks'),
      rankings,
      commish: typeof league.get('commish') === 'string' ? String(league.get('commish')) : null,
      kickoff: season.get('kickoff'),
    });
    if ('weeks' in plan) {
      for (const week of plan.weeks) tx.set(seasonRef.collection('weeks').doc(week.id), week.data, { merge: true });
      // The season keeps each group-play week's mode, so the calendar job gives those days their power-ups.
      tx.update(seasonRef, { status: 'active', scheduledAt: FieldValue.serverTimestamp(), modes: plan.modes });
    }
    return plan;
  });
  if (result === null) continue;
  if ('skip' in result) {
    console.log(`League ${league.id}, season ${seasonId}: left alone (${result.skip}).`);
  } else {
    built += 1;
    console.log(`League ${league.id}, season ${seasonId}: ${result.weeks.length} weeks scheduled, season active.`);
  }
}

// Anyone who joined after the schedule was made goes into every week still to come (ruling R44).
let folded = 0;
const ms = (value: unknown) => (value instanceof Timestamp ? value.toMillis() : typeof value === 'number' ? value : null);
for (const found of leagues) {
  if (!found.exists) continue;
  const leagueRef = found.ref;
  const result = await db.runTransaction(async (tx) => {
    const league = await tx.get(leagueRef);
    const seasonId = league.get('season');
    if (typeof seasonId !== 'string') return null;
    const seasonRef = leagueRef.collection('seasons').doc(seasonId);
    const season = await tx.get(seasonRef);
    if (!season.exists || season.get('status') !== 'active' || season.get('practice') === true) return null;
    const former = Object.keys((league.get('former') ?? {}) as Record<string, unknown>);
    const members = Object.keys((league.get('members') ?? {}) as Record<string, unknown>).filter((player) => !former.includes(player));
    const weekDocs = (await tx.get(seasonRef.collection('weeks'))).docs;
    const kickoff = String(season.get('kickoff') ?? '');
    const mondayOf = (week: FirebaseFirestore.QueryDocumentSnapshot) => String(week.get('monday') ?? (kickoff ? addDays(kickoff, 7 * (Number(week.get('week')) - 1)) : ''));
    const weeksWith = (started: (week: FirebaseFirestore.QueryDocumentSnapshot) => boolean, ended: (week: FirebaseFirestore.QueryDocumentSnapshot) => boolean = () => false): FoldWeek[] =>
      weekDocs.map((week) => ({
        id: week.id,
        week: Number(week.get('week')),
        mode: String(week.get('mode') ?? 'regular'),
        started: started(week),
        ended: ended(week),
        duos: week.get('duos') ?? null,
        joined: Object.fromEntries(Object.entries((week.get('joined') ?? {}) as Record<string, unknown>).map(([player, at]) => [player, ms(at) ?? 0])),
        ...(typeof week.get('phase') === 'string' ? { phase: String(week.get('phase')) } : {}),
        rotation: typeof week.get('rotation') === 'number' ? Number(week.get('rotation')) : null,
        pairs: (week.get('pairs') ?? []) as { a: string; b: string }[],
        teams: week.get('teams') ?? null,
        roster: week.get('roster') ?? null,
        rumbleDrawn: Boolean(week.get('rumbleDrawnAt')),
      }));
    // Nobody new: nothing more to read.
    const now = Date.now();
    // Nobody missing from any week: nothing more to read.
    if (
      !anyMissing(
        members,
        weeksWith(() => false),
      )
    )
      return null;

    // A week has started once its Monday has, and is over once its Sunday has locked, by the season's calendar.
    const mondays = [...new Set(weekDocs.map(mondayOf).filter(Boolean))];
    const sundays = mondays.map((monday) => addDays(monday, 6));
    const days = mondays.length ? await tx.getAll(...[...mondays, ...sundays].map((date) => seasonRef.collection('calendar').doc(date))) : [];
    const startOf = Object.fromEntries(days.filter((day) => day.exists).map((day) => [day.id, ms(day.get('start'))]));
    const lockOf = Object.fromEntries(days.filter((day) => day.exists).map((day) => [day.id, ms(day.get('lock'))]));
    // Newcomers in the order they joined.
    const profiles = await tx.getAll(...members.map((player) => leagueRef.collection('players').doc(player)));
    const joinedAt = Object.fromEntries(profiles.map((profile) => [profile.id, ms(profile.get('joinedAt')) ?? 0]));
    const ordered = [...members].sort((a, b) => joinedAt[a]! - joinedAt[b]! || a.localeCompare(b));
    const circle = Array.isArray(season.get('circle')) ? (season.get('circle') as string[]) : null;
    const plan = foldIn({
      members: ordered,
      circle,
      weeks: weeksWith(
        (week) => (startOf[mondayOf(week)] ?? Infinity) <= now,
        (week) => (lockOf[addDays(mondayOf(week), 6)] ?? Infinity) <= now,
      ),
      now,
    });
    if (!plan || plan.updates.length === 0) return null;
    // Rumble under way: items for the days still to come, for whoever's matchup just changed.
    const topUps = plan.updates.filter((update) => update.topUp?.length);
    const periodDays = topUps.length
      ? (
          await tx.get(
            seasonRef.collection('calendar').where(
              'period',
              'in',
              topUps.map((update) => update.id),
            ),
          )
        ).docs
      : [];
    for (const update of plan.updates) {
      const joined = update.data.joined as Record<string, number> | undefined;
      tx.update(seasonRef.collection('weeks').doc(update.id), {
        ...update.data,
        ...(joined ? { joined: Object.fromEntries(Object.entries(joined).map(([player, at]) => [player, Timestamp.fromMillis(at)])) } : {}),
        ...(update.redrawRumble ? { rumbleDrawnAt: FieldValue.delete() } : {}),
      });
      for (const day of periodDays.filter((found) => found.get('period') === update.id && (ms(found.get('start')) ?? 0) > now)) {
        for (const player of update.topUp ?? []) {
          const item = RUMBLE_ITEMS[randomInt(RUMBLE_ITEMS.length)]!;
          tx.set(seasonRef.collection('rumble').doc(`${day.id}_${player}`), { player, period: update.id, date: day.id, item, revealAt: day.get('start') });
        }
      }
    }
    if (plan.circle.length) tx.update(seasonRef, { circle: plan.circle });
    return { players: plan.joiners.length, weeks: plan.updates.length, season: seasonId };
  });
  if (!result) continue;
  folded += result.players;
  console.log(`League ${found.id}, season ${result.season}: ${result.players} newcomer${result.players === 1 ? '' : 's'} folded into ${result.weeks} week${result.weeks === 1 ? '' : 's'} still to come.`);
}

console.log(`Done: ${built} schedule${built === 1 ? '' : 's'} built, ${folded} newcomer${folded === 1 ? '' : 's'} folded in${emulator ? ' in the local emulator' : ''}.`);
