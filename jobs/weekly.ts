/**
 * Settles each finished week and keeps the standings.
 *
 *   On GitHub:  every hour (Actions, "Settle the weeks"), and by hand
 *   Locally:    FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node jobs/weekly.ts
 *
 * Once a week's Sunday locks (noon on Monday) its results post as
 * provisional; at midnight on Tuesday they are final. Safe to run any number
 * of times: it works everything out again from the logs. LEAGUE_ID limits it
 * to one league. Logs are public, so it logs counts and IDs only.
 */
import { randomInt } from 'node:crypto';
import { FieldValue, Timestamp, getFirestore, type DocumentData } from 'firebase-admin/firestore';
import { connect } from './admin.ts';
import {
  DODGE_PENALTY,
  STARTER_DARES,
  STICKER_DAYS,
  addRecords,
  bestPickers,
  dareStatus,
  oddsCalled,
  pairKey,
  pickUpset,
  weekOdds,
  rematchResult,
  scorePicks,
  seasonTrophies,
  type PickRecord,
  type TrophyPlayer,
  fastDareDue,
  fastLeagueClock,
  receiptFixes,
  rivalRecords,
  wheelPool,
  zoneClock,
  type RivalWeek,
  type StoredReceipt,
} from '../engine/src/index.ts';
import { fastClockOf } from './lib/fast.ts';
import { PRACTICE_SEASON } from '../engine/src/practice.ts';
import { PROOF_DAYS, staleProofs } from './lib/proofs.ts';
import { revealDemolitions, sameReveals } from './lib/reveals.ts';
import { approvedDares, drawsDue, type Draw } from './lib/wheel.ts';
import { settleDue, standingsFrom, type GroupWeekInput, type PlayerWeekData, type WeekLineStored } from './lib/settle.ts';
import { badgeUpdate, seasonBadgeData } from './lib/badge-facts.ts';
import { badgeProgress } from '../engine/src/badges.ts';
import { reactionCount } from './lib/activity.ts';
import { matchupOf, withWeek, type RankEntry } from './lib/ranks.ts';
import { weekReads } from './lib/week-reads.ts';
import { weekStats } from './lib/week-stats.ts';
import { drawDuos } from './lib/duos.ts';
import { playoffDue, roundDoc, roundResults } from './lib/playoff-docs.ts';
import { seedBracket, settleFinal, settleSemis, settleSuddenDeath, type Bracket, type PlayoffPeriod, type PlayoffSettings, type RoundTotals } from '../engine/src/playoffs.ts';
import { playerWeek } from '../engine/src/days.ts';
import { localDate } from '../engine/src/calendar.ts';
import { LANES } from '../engine/src/scoring.ts';
import { rumbleDraws } from './lib/rumble-draws.ts';
import { RUMBLE_ITEMS, type RumbleItem } from '../engine/src/rumble.ts';
import type { Lane } from '../engine/src/scoring.ts';
import { weekPlayers } from '../engine/src/group.ts';
import type { WeekMode } from '../engine/src/schedule.ts';

const { app, emulator } = connect();
const db = getFirestore(app);
const ms = (value: unknown) => (value instanceof Timestamp ? value.toMillis() : value);
const DAY = 86_400_000;
const plain = (data: DocumentData) => Object.fromEntries(Object.entries(data).map(([key, value]) => [key, ms(value)]));

const only = process.env.LEAGUE_ID?.trim();
// The practice job runs this for one league's practice week (SEASON_ID=practice):
// its days, results and standings, with everything that reaches past the
// season switched off, so nothing touches a profile (the commish's request,
// 2026-11-28).
const practiceRun = Boolean(only) && process.env.SEASON_ID?.trim() === PRACTICE_SEASON;
const leagues = only ? [await db.collection('leagues').doc(only).get()] : (await db.collection('leagues').get()).docs;
const now = Date.now();
let settledWeeks = 0;

for (const league of leagues) {
  const seasonId = practiceRun ? PRACTICE_SEASON : league.get('season');
  if (!league.exists || typeof seasonId !== 'string') continue;
  const seasonRef = league.ref.collection('seasons').doc(seasonId);
  const season = await seasonRef.get();
  if (!season.exists) continue;
  // Only a season the practice job made runs as practice.
  if (practiceRun && season.get('practice') !== true) continue;
  // When this job last ran, for Commish tools (the commish's request, 2026-12-01).
  if (!practiceRun) await league.ref.collection('status').doc('jobs').set({ results: FieldValue.serverTimestamp() }, { merge: true });
  const members = Object.keys((league.get('members') ?? {}) as Record<string, boolean>);

  const calendar = (await seasonRef.collection('calendar').get()).docs.map((day) => plain(day.data()));
  const weeks = (await seasonRef.collection('weeks').get()).docs.sort((a, b) => Number(a.get('week')) - Number(b.get('week')));

  // Each player's points in the weeks already settled, oldest first, for the Bust.
  const earlier: Record<string, number[]> = {};
  const addEarlier = (lines: WeekLineStored[]) => {
    for (const line of lines) (earlier[line.player] ??= []).push(line.points);
  };

  let wentFinal = false;
  for (const week of weeks) {
    const pairs = (week.get('pairs') ?? []) as { a: string; b: string }[];
    const mode = (week.get('mode') ?? 'regular') as WeekMode;
    const group: GroupWeekInput = {
      mode,
      teams: week.get('teams') ?? null,
      duos: week.get('duos') ?? null,
      bounty: week.get('bounty') ?? null,
      roster: week.get('roster') ?? null,
    };
    if (weekPlayers({ ...group, pairs }).length === 0) continue;
    // A playoff round settles in the playoff step, below; here it only has its Demolitions revealed.
    const playoff = week.get('phase') === 'playoff';
    if (week.get('status') === 'final') {
      if (!playoff) addEarlier((week.get('lines') ?? []) as WeekLineStored[]);
      continue;
    }
    const period = week.id;
    const days = calendar.filter((day) => day.period === period) as unknown as Parameters<typeof settleDue>[0]['days'];
    if (days.length === 0) continue;

    // 2v2: the duos are drawn once the week starts on its Monday, at random or as "frenemies".
    const monday = Math.min(...days.map((day) => day.start));
    const order = [...(group.roster ?? [])]
      .map((player) => ({ player, key: randomInt(1_000_000_000) }))
      .sort((a, b) => a.key - b.key)
      .map((item) => item.player);
    const rivals = (weeks.find((found) => Number(found.get('week')) === 1)?.get('pairs') ?? []) as { a: string; b: string }[];
    const drawn = drawDuos({ mode, duos: group.duos, pairing: week.get('pairing'), rivals, order, start: monday, now });
    if (drawn) {
      await week.ref.set({ duos: drawn.duos, targets: drawn.targets, noDemolition: drawn.noDemolition, drawnAt: FieldValue.serverTimestamp() }, { merge: true });
      group.duos = drawn.duos;
      console.log(`League ${league.id}, ${period}: ${drawn.duos.length} 2v2 matchup${drawn.duos.length === 1 ? '' : 's'} drawn.`);
    }

    // Rumble: a week ahead, every player in a 1v1 gets a sealed item for each day.
    const draws = rumbleDraws({ mode, drawnAt: week.get('rumbleDrawnAt'), period, pairs, days, now, pick: () => RUMBLE_ITEMS[randomInt(RUMBLE_ITEMS.length)]! });
    if (draws) {
      const batch = db.batch();
      for (const draw of draws) batch.set(seasonRef.collection('rumble').doc(draw.id), { ...draw.data, revealAt: Timestamp.fromMillis(draw.data.revealAt) });
      batch.set(week.ref, { rumbleDrawnAt: FieldValue.serverTimestamp() }, { merge: true });
      await batch.commit();
      console.log(`League ${league.id}, ${period}: ${draws.length} Rumble items drawn and sealed.`);
    }

    // This period's Demolitions and Boots: one query, and nothing more while none can be revealed or settled.
    const sealed = await seasonRef.collection('sealed').where('period', '==', period).get();
    const demolitions = sealed.docs.filter((item) => item.get('kind') === 'demolition').map((item) => plain(item.data()) as unknown as Parameters<typeof settleDue>[0]['demolitions'][number]);
    const reads = weekReads({ days, players: weekPlayers({ ...group, pairs }), demolitions, now });
    if (!reads) continue;

    const players: Record<string, PlayerWeekData> = {};
    for (const player of reads.players) {
      const logs = await db.getAll(...days.map((day) => seasonRef.collection('days').doc(`${player}_${day.date}`)));
      const kit = await seasonRef.collection('kit').where('player', '==', player).get();
      const fixes = await seasonRef.collection('adjustments').where('player', '==', player).get();
      // Receipts count like the commish's fixes: backed down, or failed once the deadline passes.
      const asked = await seasonRef.collection('receipts').where('target', '==', player).get();
      // The weekly goal (ruling R64) only counts once the week settles.
      const goal = reads.settle ? await seasonRef.collection('weekly').doc(`${player}_${period}`).get() : null;
      players[player] = {
        weekly: goal?.exists ? { done: goal.get('done') === true } : null,
        logs: Object.fromEntries(logs.filter((log) => log.exists).map((log) => [log.get('date'), plain(log.data()!) as unknown as PlayerWeekData['logs'][string]])),
        kit: kit.docs.map((play) => plain(play.data()) as unknown as PlayerWeekData['kit'][number]),
        adjustments: [
          ...fixes.docs.map((fix) => plain(fix.data()) as unknown as PlayerWeekData['adjustments'][number]),
          ...receiptFixes(
            asked.docs.map((receipt) => plain(receipt.data()) as unknown as StoredReceipt),
            now,
          ),
        ],
      };
    }

    // Demolitions whose day has locked, with how they went, for the feed.
    const reveals = revealDemolitions({ par: season.get('par'), timeZone: season.get('timeZone'), days, players, demolitions, now });
    if (!sameReveals(reveals, week.get('reveals'))) {
      await week.ref.set({ reveals }, { merge: true });
      console.log(`League ${league.id}, ${period}: ${reveals.length} Demolition${reveals.length === 1 ? '' : 's'} revealed.`);
    }

    if (playoff) continue;

    // A Rumble week plays its items and Boots.
    if (mode === 'rumble' && reads.settle) {
      const items = await seasonRef.collection('rumble').where('period', '==', period).get();
      group.rumble = {
        items: Object.fromEntries(items.docs.map((item) => [item.id, item.get('item') as RumbleItem])),
        boots: sealed.docs.filter((item) => item.get('kind') === 'boot').map((item) => ({ player: String(item.get('player')), target: String(item.get('target')), date: String(item.get('date')), lane: item.get('lane') as Lane })),
      };
    }
    const settled = settleDue({
      ...group,
      week: Number(week.get('week')),
      period,
      par: season.get('par'),
      timeZone: season.get('timeZone'),
      days,
      pairs,
      players,
      demolitions,
      earlier,
      // Players marked as left (ruling R14) play on as no-shows, out of the awards.
      away: Object.keys((league.get('former') ?? {}) as Record<string, string>),
      // Anyone added after the week started: The House's points on the days before (ruling R45).
      joined: plain(week.get('joined') ?? {}) as Record<string, number>,
      now,
    });
    if (!settled) continue;

    await week.ref.set(
      {
        status: settled.status,
        results: settled.results,
        house: settled.house,
        awards: settled.awards,
        lines: settled.lines,
        group: settled.group,
        // Each player's habits this week, for Telemetry's league comparison.
        stats: weekStats({ par: Number(season.get('par')), days: days as unknown as Parameters<typeof weekStats>[0]['days'], players }),
        ...(week.get('settledAt') ? {} : { settledAt: FieldValue.serverTimestamp() }),
        ...(settled.status === 'final' ? { finalAt: FieldValue.serverTimestamp() } : {}),
      },
      { merge: true },
    );
    settledWeeks += 1;
    if (settled.status === 'final') {
      addEarlier(settled.lines);
      // Each player's final weeks before this one, for the week's odds in the picks summary.
      const histories: Record<string, RankEntry[]> = {};
      // Ranks update when results go final: each player's history gains the week (SCOPE.md, "Ranks and trophies").
      // Never from a practice week.
      for (const line of practiceRun ? [] : settled.lines) {
        const profile = league.ref.collection('players').doc(line.player);
        const found = await profile.get();
        if (!found.exists) continue;
        histories[line.player] = (found.get('rankHistory') ?? []) as RankEntry[];
        const result = settled.results[line.player];
        const ranked = withWeek((found.get('rankHistory') ?? []) as RankEntry[], {
          season: seasonId,
          period,
          points: line.points,
          par: Number(season.get('par')),
          ...matchupOf(result),
        });
        await profile.set({ rank: ranked.rank, rankHistory: ranked.history }, { merge: true });
        // A rank change is news for the league feed.
        const before = found.get('rank') as string | undefined;
        if (before !== ranked.rank) {
          await league.ref
            .collection('feed')
            .doc(`rank_${line.player}_${seasonId}_${period}`)
            .set({ at: FieldValue.serverTimestamp(), kind: 'rank', player: line.player, data: { rank: ranked.rank, from: before ?? null } });
        }
      }
      // Predictions for this week: each player's picks are scored, and a
      // summary goes in the feed: the best record, the biggest upset, and how
      // many picked (ruling R25).
      const pickDocs = await seasonRef.collection('predictions').where('period', '==', period).get();
      const pairs = (week.get('pairs') ?? []) as { a: string; b: string }[];
      const scored: Record<string, PickRecord> = {};
      const lists: string[][] = [];
      for (const doc of pickDocs.docs) {
        const picks = (doc.get('picks') ?? []) as string[];
        const record = scorePicks(picks, pairs, settled.results);
        scored[String(doc.get('player'))] = record;
        lists.push(picks);
        await doc.ref.update({ ...record, scoredAt: FieldValue.serverTimestamp() });
      }
      const pickers = Object.values(scored).filter((record) => record.made > 0).length;
      if (pickers > 0 && !practiceRun) {
        const top = bestPickers(scored);
        const best = top.length > 0 ? scored[top[0]!]! : { right: 0, made: 0 };
        // What the week's odds expected, against what happened.
        const weekNumber = Number(week.get('week'));
        const odds = Object.fromEntries(pairs.map((pair) => [pairKey(pair), weekOdds(histories[pair.a], histories[pair.b], seasonId, weekNumber)]));
        const upset = pickUpset(lists, pairs, settled.results);
        const upsetPair = upset ? pairs.find((pair) => (pair.a === upset.winner && pair.b === upset.loser) || (pair.b === upset.winner && pair.a === upset.loser)) : undefined;
        const upsetChance = upset && upsetPair ? (upsetPair.a === upset.winner ? odds[pairKey(upsetPair)]! : 1 - odds[pairKey(upsetPair)]!) : null;
        await league.ref
          .collection('feed')
          .doc(`picks_${seasonId}_${period}`)
          .set({
            at: FieldValue.serverTimestamp(),
            kind: 'picks',
            player: top[0] ?? null,
            data: { top, right: best.right, made: best.made, week: weekNumber, pickers, upset: upset ? { ...upset, chance: upsetChance } : null, expected: oddsCalled(pairs, odds, settled.results) },
          });
      }

      // Rematches raced this week: most points wins, and the loser's car
      // wears an L for a week. Counted again if the week is unlocked.
      const races = await seasonRef.collection('rematches').where('period', '==', period).get();
      for (const race of races.docs) {
        const from = String(race.get('from'));
        const to = String(race.get('to'));
        const pointsOf = (player: string) => settled.lines.find((line) => line.player === player)?.points ?? 0;
        const result = rematchResult(from, to, pointsOf(from), pointsOf(to));
        await race.ref.update({ winner: result.winner, points: { [from]: pointsOf(from), [to]: pointsOf(to) }, settledAt: FieldValue.serverTimestamp() });
        if (result.loser && !race.get('settledAt') && !practiceRun) {
          await league.ref
            .collection('players')
            .doc(result.loser)
            .update({ 'stickers.L': { until: Timestamp.fromMillis(now + STICKER_DAYS * DAY) } })
            .catch((error: { code?: number }) => {
              if (error.code !== 5) throw error;
            });
        }
      }
      wentFinal = true;
    }
    console.log(`League ${league.id}, ${period}: ${settled.status}, ${settled.lines.length} players.`);
  }

  // A practice week stops here, with its standings: no Wheel, badges,
  // rivalries, playoffs or trophies.
  if (practiceRun) {
    await standingsStep(league, seasonRef, seasonId, members, {});
    continue;
  }

  // The Wheel of Shame: once a week is final, a sealed draw for each of its
  // spinners, and a new one when a dare's proof is voted down. The pool is the
  // draft's dares that stand, then starter dares in a random order.
  const finalWeeks = (await seasonRef.collection('weeks').get()).docs.filter((week) => week.get('status') === 'final' && Array.isArray(week.get('awards')?.wheel));
  // Each dodged dare (no proof by the deadline) takes 3 Season Points off.
  const penalties: Record<string, number> = {};
  const daresDone: Record<string, number> = {};
  if (finalWeeks.length > 0) {
    const spins = await seasonRef.collection('spins').get();
    const proofVotes = (await seasonRef.collection('votes').where('kind', '==', 'proof').get()).docs.map((vote) => vote.data());
    let pool: string[] | null = null;
    const poolNow = async () => {
      if (pool) return pool;
      const dares = (await seasonRef.collection('dares').get()).docs.map((dare) => ({ player: dare.id, text: String(dare.get('text')), version: Number(dare.get('version')), removed: dare.get('removed') === true }));
      const votes = (await seasonRef.collection('votes').where('kind', '==', 'dare').get()).docs.map((vote) => ({ player: String(vote.get('player')), version: Number(vote.get('version')), choice: String(vote.get('choice')) }));
      // Starter dares the commish took off the Wheel stay off it.
      const removed = ((await seasonRef.collection('config').doc('wheel').get()).get('removedStarters') ?? []) as number[];
      const order = STARTER_DARES.map((_, index) => ({ index, key: randomInt(1_000_000_000) }))
        .filter((item) => !removed.includes(item.index))
        .sort((a, b) => a.key - b.key)
        .map((item) => item.index);
      pool = wheelPool(approvedDares(dares, votes, Math.max(0, members.length - 1)), STARTER_DARES, order);
      return pool;
    };
    for (const week of finalWeeks) {
      const existing = (week.get('wheel') ?? {}) as Record<string, Draw>;
      const statuses = Object.values(existing).map((draw) => {
        const spin = spins.docs.find((found) => found.id === draw.id);
        const votes = proofVotes.filter((vote) => vote.draw === draw.id);
        const status = dareStatus({
          spunAt: spin ? Number(ms(spin.get('at'))) : null,
          proofAt: spin?.get('proofAt') ? Number(ms(spin.get('proofAt'))) : null,
          dueAt: Number(ms(draw.dueAt)),
          now,
          eligible: Math.max(0, members.length - 1),
          counts: votes.filter((vote) => vote.choice === 'counts').length,
          doesntCount: votes.filter((vote) => vote.choice === 'doesntCount').length,
        });
        return { draw, status };
      });
      for (const { draw, status } of statuses) {
        // A dodged Season Dare comes after the season, so it costs no Season Points: only the sticker.
        if (status === 'dodged' && week.get('phase') !== 'playoff') penalties[draw.player] = (penalties[draw.player] ?? 0) + DODGE_PENALTY;
        // A dodge also puts the Dare Dodger sticker on the car for a week from the deadline, once.
        if (status === 'dodged' && !(draw as Draw & { dodgedAt?: unknown }).dodgedAt) {
          const until = Timestamp.fromMillis(Number(ms(draw.dueAt)) + STICKER_DAYS * DAY);
          await league.ref
            .collection('players')
            .doc(draw.player)
            .update({ 'stickers.dodger': { until } })
            .catch((error: { code?: number }) => {
              if (error.code !== 5) throw error;
            });
          await week.ref.update({ [`wheel.${draw.id}.dodgedAt`]: FieldValue.serverTimestamp() });
        }
        if (status === 'counted') daresDone[draw.player] = (daresDone[draw.player] ?? 0) + 1;
      }
      const redo = statuses.filter(({ status }) => status === 'redo').map(({ draw }) => draw.id);
      const spinners = (week.get('awards').wheel as string[]).filter((player) => player !== 'HOUSE');
      const needsDraw = spinners.some((player) => !existing[`${week.id}_${player}_1`]) || redo.length > 0;
      if (!needsDraw) continue;
      // A fast test league's dares are due on its own clock.
      const fast = fastClockOf({ demo: league.get('demo') }, { fast: plain(season.get('fast') ?? {}), practice: season.get('practice') });
      const dueOf = fast ? (drawnAt: number) => fastDareDue(String(season.get('kickoff')), fast, drawnAt) : undefined;
      // The Whiff Bowl's loser spins for the Season Dare the commish picked, if there is one.
      const seasonDare = typeof week.get('seasonDare') === 'string' ? [String(week.get('seasonDare'))] : null;
      const due = drawsDue({ period: week.id, spinners, existing, redo, pool: seasonDare ?? (await poolNow()), now, timeZone: season.get('timeZone'), dueOf, roll: () => randomInt(1_000_000_000) });
      if (due.length === 0) continue;
      const batch = db.batch();
      for (const { draw, slice } of due) {
        batch.set(seasonRef.collection('sealed').doc(`wheel_${draw.id}`), { kind: 'wheel', draw: draw.id, slice, dare: draw.pool[slice] });
        // Times are stored as timestamps: the security rules compare the deadline with the server's clock.
        batch.set(week.ref, { wheel: { [draw.id]: { ...draw, drawnAt: Timestamp.fromMillis(draw.drawnAt), dueAt: Timestamp.fromMillis(draw.dueAt) } } }, { merge: true });
      }
      await batch.commit();
      console.log(`League ${league.id}, ${week.id}: ${due.length} Wheel draw${due.length === 1 ? '' : 's'} sealed.`);
    }
  }

  // Proof photos go after 14 days, for receipts and Wheel dares alike. Only
  // their times are read, never the photos.
  for (const kind of ['proofs', 'dareProofs']) {
    const proofs = await seasonRef.collection(kind).select('at').get();
    const stale = staleProofs(
      proofs.docs.map((proof) => ({ id: proof.id, at: Number(ms(proof.get('at'))) })),
      now,
    );
    for (let start = 0; start < stale.length; start += 400) {
      const batch = db.batch();
      for (const id of stale.slice(start, start + 400)) batch.delete(seasonRef.collection(kind).doc(id));
      await batch.commit();
    }
    if (stale.length > 0) console.log(`League ${league.id}: ${stale.length} ${kind === 'proofs' ? 'receipt' : 'dare'} photo${stale.length === 1 ? '' : 's'} deleted after ${PROOF_DAYS} days.`);
  }

  // A playoff round settled on the last run: its results count for badges and rivalry records.
  if (season.get('badgesDue') === true) {
    wentFinal = true;
    await seasonRef.update({ badgesDue: FieldValue.delete() });
  }

  // The trophy case's facts, once the regular season is over (see below).
  type TrophyFacts = { players: Record<string, TrophyPlayer>; prophets: { players: string[]; right: number } };
  let trophyFacts: TrophyFacts | null = null;

  // Badges (SCOPE.md, "Garage and achievements"): once a week goes final,
  // each player's season is checked again. What is newly earned is kept for
  // good and announced in the league feed. One read of the season a week.
  if (wentFinal) {
    const fresh = await (async () => {
      const [allWeeks, days, kit, fixes, asked, sealed, wall, races, predictions] = await Promise.all([
        seasonRef.collection('weeks').get(),
        seasonRef.collection('days').get(),
        seasonRef.collection('kit').get(),
        seasonRef.collection('adjustments').get(),
        seasonRef.collection('receipts').get(),
        seasonRef.collection('sealed').where('kind', '==', 'demolition').get(),
        league.ref.collection('wall').get(),
        seasonRef.collection('rematches').get(),
        seasonRef.collection('predictions').get(),
      ]);
      const rematchWins: Record<string, number> = {};
      for (const race of races.docs) {
        const winner = race.get('winner');
        if (typeof winner === 'string') rematchWins[winner] = (rematchWins[winner] ?? 0) + 1;
      }
      const finals = allWeeks.docs.filter((week) => week.get('status') === 'final' && week.get('results')).sort((a, b) => Number(a.get('week')) - Number(b.get('week')));
      const fast = fastClockOf({ demo: league.get('demo') }, { fast: plain(season.get('fast') ?? {}), practice: season.get('practice') });
      const clock = fast ? fastLeagueClock(String(season.get('kickoff')), fast) : zoneClock(String(season.get('timeZone')));
      const lockOf = (date: string) => calendar.find((day) => day.date === date)?.lock as number | undefined;
      const players: Parameters<typeof seasonBadgeData>[0]['players'] = {};
      const mineOf = (player: string) => (players[player] ??= { logs: {}, kit: [], adjustments: [], demolitionsOn: [] });
      for (const log of days.docs) mineOf(String(log.get('player'))).logs[String(log.get('date'))] = plain(log.data()) as never;
      for (const play of kit.docs) mineOf(String(play.get('player'))).kit.push(plain(play.data()) as never);
      for (const fix of fixes.docs) mineOf(String(fix.get('player'))).adjustments.push(plain(fix.data()) as never);
      const receiptsBy: Record<string, StoredReceipt[]> = {};
      for (const receipt of asked.docs) (receiptsBy[String(receipt.get('target'))] ??= []).push(plain(receipt.data()) as unknown as StoredReceipt);
      for (const [player, list] of Object.entries(receiptsBy)) mineOf(player).adjustments.push(...receiptFixes(list, now));
      for (const hit of sealed.docs) {
        const lock = lockOf(String(hit.get('date')));
        if (lock !== undefined && now >= lock) mineOf(String(hit.get('target'))).demolitionsOn.push({ date: String(hit.get('date')), lane: hit.get('lane') });
      }
      // Rumble's items and Boots, only when the season has had a Rumble week.
      const seasonRumble = async () => {
        if (!finals.some((week) => week.get('mode') === 'rumble')) return undefined;
        const [items, boots] = await Promise.all([seasonRef.collection('rumble').get(), seasonRef.collection('sealed').where('kind', '==', 'boot').get()]);
        return {
          items: Object.fromEntries(items.docs.map((item) => [item.id, item.get('item') as RumbleItem])),
          boots: boots.docs.map((boot) => ({ player: String(boot.get('player')), target: String(boot.get('target')), date: String(boot.get('date')), lane: boot.get('lane') as Lane })),
        };
      };
      const history = seasonBadgeData({
        season: seasonId,
        par: Number(season.get('par')),
        clock,
        calendar: calendar as never,
        weeks: finals.map((week) => ({ period: week.id, results: week.get('results'), awards: week.get('awards'), reveals: week.get('reveals') ?? [], group: week.get('group') ?? null })),
        players,
        rumble: await seasonRumble(),
      });
      // The season is over once every regular week is final: then the most beers is a shame badge.
      const regular = Number(season.get('regularWeeks'));
      const over = finals.length >= regular && regular > 0;
      // The season's best predictions record wins Prophet, once the season is over.
      const pickRecords: Record<string, PickRecord[]> = {};
      for (const doc of predictions.docs) {
        if (typeof doc.get('made') === 'number') (pickRecords[String(doc.get('player'))] ??= []).push({ made: Number(doc.get('made')), right: Number(doc.get('right') ?? 0) });
      }
      const prophets = bestPickers(Object.fromEntries(Object.entries(pickRecords).map(([player, list]) => [player, addRecords(list)])));
      if (over) {
        trophyFacts = {
          players: Object.fromEntries(members.map((player) => [player, { days: history[player]?.days ?? [], weeks: history[player]?.weeks ?? [] }])),
          prophets: { players: prophets, right: prophets.length ? addRecords(pickRecords[prophets[0]!] ?? []).right : 0 },
        };
      }
      const beers: Record<string, number> = {};
      for (const week of finals) for (const line of (week.get('lines') ?? []) as WeekLineStored[]) beers[line.player] = (beers[line.player] ?? 0) + line.beers;
      const mostBeers = Math.max(0, ...Object.values(beers));
      const posts = wall.docs.map((post) => ({ id: post.id, ...plain(post.data()) })) as unknown as (Parameters<typeof reactionCount>[0] & { kind: string; deleted?: boolean })[];
      const news: { player: string; badge: string }[] = [];
      for (const player of members) {
        const profile = league.ref.collection('players').doc(player);
        const found = await profile.get();
        if (!found.exists) continue;
        const mine = posts.filter((post) => post.by === player && !post.deleted);
        const had = Object.keys((found.get('badges') ?? {}) as Record<string, unknown>);
        const facts: Parameters<typeof badgeUpdate>[1] = {
          days: history[player]?.days ?? [],
          weeks: history[player]?.weeks ?? [],
          finishedSeasons: over ? [{ id: seasonId, mostBeers: mostBeers > 0 && beers[player] === mostBeers }] : [],
          commishSeasons: league.get('commish') === player && finals.length > 0 ? 1 : 0,
          tauntsSent: mine.filter((post) => post.kind === 'taunt' || post.kind === 'quick').length,
          bragReactions: mine.filter((post) => post.kind === 'brag').map(reactionCount),
          reactionsReceived: mine.reduce((sum, post) => sum + reactionCount(post), 0),
          daresCompleted: daresDone[player] ?? 0,
          reachedGrandChamp: ((found.get('rankHistory') ?? []) as RankEntry[]).some((entry) => entry.rank === 'grandChamp'),
          rematchesWon: rematchWins[player] ?? 0,
          bestPicker: over && prophets.includes(player),
          reachedFinal: season.get('finalists')?.includes?.(player) === true,
          wonSeason: season.get('champion') === player,
        };
        const update = badgeUpdate(had, facts);
        // How close they are to each badge still to earn, for the Garage and the badge list (the commish's request, 2026-12-02).
        const progress = badgeProgress(facts);
        if (JSON.stringify(progress) !== JSON.stringify(found.get('badgeProgress') ?? {})) await profile.update({ badgeProgress: progress });
        if (update.fresh.length === 0) continue;
        await profile.set({ badges: Object.fromEntries(update.fresh.map((badge) => [badge, { at: FieldValue.serverTimestamp(), season: seasonId }])) }, { merge: true });
        for (const badge of update.fresh) {
          await league.ref.collection('feed').doc(`badge_${player}_${badge}`).set({ at: FieldValue.serverTimestamp(), kind: 'badge', player, data: { badge } });
          news.push({ player, badge });
        }
      }
      return news.length;
    })();
    if (fresh > 0) console.log(`League ${league.id}: ${fresh} badge${fresh === 1 ? '' : 's'} earned.`);
  }

  // Rivalry records (SCOPE.md, "Rivalry record"): once a week goes final,
  // each player's all-time head-to-head is worked out again from every final
  // week of every season, and kept on their profile, which the screens that
  // show players already read.
  if (wentFinal) {
    const finals: RivalWeek[] = [];
    for (const each of (await league.ref.collection('seasons').get()).docs) {
      // A practice week never counts.
      if (each.id === PRACTICE_SEASON || each.get('practice') === true) continue;
      for (const week of (await each.ref.collection('weeks').where('status', '==', 'final').get()).docs) {
        if (week.get('results')) finals.push({ season: each.id, week: Number(week.get('week')), results: week.get('results') });
      }
    }
    const records = rivalRecords(finals);
    for (const player of members) {
      await league.ref
        .collection('players')
        .doc(player)
        .update({ rivals: records[player] ?? {} })
        .catch((error: { code?: number }) => {
          // A member with no profile has nothing to keep.
          if (error.code !== 5) throw error;
        });
    }
    console.log(`League ${league.id}: rivalry records from ${finals.length} final week${finals.length === 1 ? '' : 's'}.`);
  }

  const rows = await standingsStep(league, seasonRef, seasonId, members, penalties);

  // The playoffs (SCOPE.md, "Playoffs"): seeded from the standings once the
  // last regular week posts, then each round settled at 6 pm the day after
  // its last day locks, when its receipts are closed. With no playoffs, the
  // Season Points leader is champion once the regular season is final.
  // Players marked as left (ruling R14) are out of the playoffs and the Whiff Bowl.
  const away = Object.keys((league.get('former') ?? {}) as Record<string, string>);
  const playoffTrophies = await playoffStep(
    league,
    seasonRef,
    season,
    seasonId,
    calendar,
    weeks,
    rows.map((row) => row.player).filter((player) => !away.includes(player)),
  );

  // The trophy case (SCOPE.md, "Season trophy case"): once every regular
  // week is final, the regular season's trophies, kept for good.
  // Set inside the badge step's closure, which TypeScript can't follow.
  const facts = trophyFacts as TrophyFacts | null;
  if (facts) {
    const top = rows[0];
    const trophies = { ...seasonTrophies({ ...facts, leader: top ? { player: top.player, points: top.seasonPoints } : null }), ...playoffTrophies };
    await league.ref
      .collection('trophies')
      .doc(seasonId)
      .set({ season: seasonId, name: String(season.get('name') ?? seasonId), at: FieldValue.serverTimestamp(), trophies });
    console.log(`League ${league.id}, season ${seasonId}: ${Object.keys(trophies).length} trophies awarded.`);
  }
}

console.log(`Done: ${settledWeeks} week${settledWeeks === 1 ? '' : 's'} settled${emulator ? ' in the local emulator' : ''}.`);

/** Each player's points and beers across a playoff round's days, and for sudden death whether they missed a goal. */
async function roundTotals(seasonRef: FirebaseFirestore.DocumentReference, par: number, period: string, days: Parameters<typeof playerWeek>[0]['days'], players: string[], now: number): Promise<RoundTotals> {
  const totals: RoundTotals = {};
  const sealed = await seasonRef.collection('sealed').where('period', '==', period).get();
  const demolitions = sealed.docs.filter((item) => item.get('kind') === 'demolition').map((item) => ({ target: String(item.get('target')), date: String(item.get('date')), lane: item.get('lane') as Lane }));
  for (const player of players) {
    const [logs, kit, fixes, asked, goal] = await Promise.all([
      db.getAll(...days.map((day) => seasonRef.collection('days').doc(`${player}_${day.date}`))),
      seasonRef.collection('kit').where('player', '==', player).where('period', '==', period).get(),
      seasonRef.collection('adjustments').where('player', '==', player).get(),
      seasonRef.collection('receipts').where('target', '==', player).get(),
      seasonRef.collection('weekly').doc(`${player}_${period}`).get(),
    ]);
    const week = playerWeek({
      par,
      days,
      logs: Object.fromEntries(logs.filter((log) => log.exists).map((log) => [String(log.get('date')), plain(log.data()!) as unknown as PlayerWeekData['logs'][string]])),
      kit: kit.docs.map((play) => plain(play.data()) as unknown as PlayerWeekData['kit'][number]),
      demolitionsOn: demolitions.filter((hit) => hit.target === player).map(({ date, lane }) => ({ date, lane })),
      adjustments: [
        ...fixes.docs.map((fix) => plain(fix.data()) as unknown as PlayerWeekData['adjustments'][number]),
        ...receiptFixes(
          asked.docs.map((receipt) => plain(receipt.data()) as unknown as StoredReceipt),
          now,
        ),
      ],
      now,
      weekly: goal.exists ? { done: goal.get('done') === true } : null,
    });
    // Sudden death: the first to miss any goal loses; a no-show missed them all.
    const missed = week.cells.some((cell) => cell.score !== null && (cell.score.kind === 'noShow' || LANES.some((lane) => !['hit', 'boosted', 'swappedIn'].includes(cell.score!.goals[lane]))));
    totals[player] = { points: week.totals.points, beers: week.totals.beers, missed };
  }
  return totals;
}

/** The playoff step: seed, settle the round that is due, and crown the champion. Returns the playoff trophies so far. */
/**
 * Ruling R21: everyone who finished the season (in the standings, and not
 * marked as left) gets its decal, kept on their profile with the year it
 * ended in league time: `seasons.s1 = 2027`.
 */
async function seasonDecals(league: FirebaseFirestore.DocumentSnapshot, seasonId: string, players: readonly string[], timeZone: string): Promise<void> {
  const year = Number(localDate(Date.now(), timeZone).slice(0, 4));
  for (const player of players) {
    await league.ref
      .collection('players')
      .doc(player)
      .update({ [`seasons.${seasonId}`]: year })
      .catch((error: { code?: number }) => {
        // A player with no profile has nothing to keep it on.
        if (error.code !== 5) throw error;
      });
  }
  console.log(`League ${league.id}, season ${seasonId}: season decals for ${players.length} players.`);
}

async function playoffStep(
  league: FirebaseFirestore.DocumentSnapshot,
  seasonRef: FirebaseFirestore.DocumentReference,
  season: FirebaseFirestore.DocumentSnapshot,
  seasonId: string,
  calendar: Record<string, unknown>[],
  weeks: FirebaseFirestore.QueryDocumentSnapshot[],
  ranked: string[],
): Promise<Record<string, { winners: string[]; value: number }>> {
  const settings: PlayoffSettings = { playoffs: ['oneWeek', 'twoWeeks'].includes(season.get('playoffs')) ? season.get('playoffs') : 'none', playoffSize: season.get('playoffSize') === 2 ? 2 : 4 };
  const regularWeeks = Number(season.get('regularWeeks'));
  const regular = weeks.filter((week) => week.get('phase') !== 'playoff');
  const crowned = (champion: string | null, finalist: string | null, whiffLoser: string | null) => ({
    ...(champion ? { champion: { winners: [champion], value: 0 } } : {}),
    ...(finalist ? { finalist: { winners: [finalist], value: 0 } } : {}),
    ...(whiffLoser ? { whiffBowl: { winners: [whiffLoser], value: 0 } } : {}),
  });

  // No playoffs: the Season Points leader is champion once every regular week is final.
  if (settings.playoffs === 'none') {
    const over = regular.length >= regularWeeks && regular.every((week) => week.get('status') === 'final');
    const leader = over ? (ranked[0] ?? null) : null;
    if (leader && season.get('champion') !== leader) {
      // The season is over: the offseason starts (SCOPE.md, "Seasons").
      await seasonRef.update({ champion: leader, badgesDue: true, status: 'finished', finishedAt: FieldValue.serverTimestamp() });
      await league.ref.update({ banner: { player: leader, season: seasonId } });
      await seasonDecals(league, seasonId, ranked, String(season.get('timeZone')));
      console.log(`League ${league.id}, season ${seasonId}: champion crowned, with no playoffs.`);
    }
    return crowned(leader, null, null);
  }

  const bracketRef = seasonRef.collection('playoffs').doc('bracket');
  const found = await bracketRef.get();
  let bracket = found.exists ? (found.data() as Bracket) : null;
  const days = calendar.filter((day) => day.phase === 'playoff') as unknown as (Parameters<typeof playerWeek>[0]['days'][number] & { kind: string; week: number })[];
  const roundDays = (period: string) => days.filter((day) => day.period === period && day.kind === 'play').sort((a, b) => a.start - b.start);
  const locks = Object.fromEntries((['p01', 'p02', 'p03'] as const).filter((period) => roundDays(period).length > 0).map((period) => [period, roundDays(period).at(-1)!.lock]));
  const weekOf = (period: string) => Number(roundDays(period)[0]?.week ?? regularWeeks + 1);
  const lastRegular = regular.find((week) => Number(week.get('week')) === regularWeeks);
  const step = playoffDue({ bracket, regularDone: Boolean(lastRegular?.get('results')), locks, now });
  if (!step) return bracket ? crowned(bracket.champion, bracket.finalist, bracket.whiff?.loser ?? null) : {};

  const par = Number(season.get('par'));
  const batch = db.batch();
  const writeRound = (period: PlayoffPeriod) => batch.set(seasonRef.collection('weeks').doc(period), roundDoc(bracket!, period, weekOf(period)), { merge: true });
  if (step === 'seed') {
    bracket = seedBracket(ranked, settings);
    if (!bracket) return {};
    if (bracket.size === 4) writeRound('p01');
    else {
      writeRound('p02');
      writeRound('p03');
    }
    console.log(`League ${league.id}, season ${seasonId}: playoffs seeded, ${bracket.seeds.length} in and ${bracket.outside.length} in the Whiff Bowl.`);
  } else if (step === 'semis') {
    const players = [...bracket!.semis, ...(bracket!.whiff?.pairs ?? [])].flatMap((game) => [game.a, game.b]).filter((player): player is string => player !== null);
    const totals = await roundTotals(seasonRef, par, 'p01', roundDays('p01'), players, now);
    bracket = settleSemis(bracket!, totals);
    batch.set(seasonRef.collection('weeks').doc('p01'), { status: 'final', results: roundResults([...bracket.semis, ...(bracket.whiff?.pairs ?? [])], totals), finalAt: FieldValue.serverTimestamp() }, { merge: true });
    writeRound('p02');
    writeRound('p03');
    console.log(`League ${league.id}, season ${seasonId}: semifinals settled.`);
  } else if (step === 'final') {
    const final = bracket!.final!;
    const players = [final.a, ...(final.b ? [final.b] : []), ...(bracket!.whiff?.loser ? [] : (bracket!.whiff?.racers ?? []))];
    const totals = await roundTotals(seasonRef, par, 'p02', roundDays('p02'), players, now);
    bracket = settleFinal(bracket!, totals);
    // The Whiff Bowl's loser spins the Wheel for the Season Dare, or for the usual pool if none was picked.
    const dare = bracket.whiff?.loser ? (await seasonRef.collection('config').doc('seasonDare').get()).get('text') : undefined;
    batch.set(
      seasonRef.collection('weeks').doc('p02'),
      {
        status: 'final',
        results: bracket.champion ? roundResults([bracket.final!], totals) : {},
        totals,
        finalAt: FieldValue.serverTimestamp(),
        ...(bracket.whiff?.loser ? { awards: { mvp: [], bust: [], wheel: [bracket.whiff.loser] }, ...(typeof dare === 'string' ? { seasonDare: dare } : {}) } : {}),
      },
      { merge: true },
    );
    console.log(`League ${league.id}, season ${seasonId}: final ${bracket.suddenDeath ? 'level: sudden death' : 'settled'}.`);
  } else {
    const final = bracket!.final!;
    const pair = [final.a, final.b!];
    const day = await roundTotals(seasonRef, par, 'p03', roundDays('p03'), pair, now);
    const before = await roundTotals(seasonRef, par, 'p02', roundDays('p02'), pair, now);
    const round = Object.fromEntries(pair.map((player) => [player, { points: before[player]!.points, beers: before[player]!.beers + day[player]!.beers }]));
    bracket = settleSuddenDeath(bracket!, day, round);
    batch.set(seasonRef.collection('weeks').doc('p03'), { status: 'final', results: roundResults([bracket.final!], day), finalAt: FieldValue.serverTimestamp() }, { merge: true });
    console.log(`League ${league.id}, season ${seasonId}: sudden death settled.`);
  }
  batch.set(bracketRef, bracket);
  if (step !== 'seed') batch.update(seasonRef, { badgesDue: true });
  if (bracket.champion) {
    // The season is over: the offseason starts (SCOPE.md, "Seasons").
    batch.update(seasonRef, { champion: bracket.champion, finalists: [bracket.champion, ...(bracket.finalist ? [bracket.finalist] : [])], status: 'finished', finishedAt: FieldValue.serverTimestamp() });
    batch.update(league.ref, { banner: { player: bracket.champion, season: seasonId } });
    batch.set(league.ref.collection('feed').doc(`champion_${seasonId}`), {
      at: FieldValue.serverTimestamp(),
      kind: 'champion',
      player: bracket.champion,
      data: { season: seasonId, finalist: bracket.finalist, whiffLoser: bracket.whiff?.loser ?? null },
    });
  }
  await batch.commit();
  if (bracket.champion) {
    // The playoff trophies join the season's trophy case.
    await league.ref
      .collection('trophies')
      .doc(seasonId)
      .set({ season: seasonId, trophies: crowned(bracket.champion, bracket.finalist, bracket.whiff?.loser ?? null) }, { merge: true });
    await seasonDecals(league, seasonId, ranked, String(season.get('timeZone')));
    console.log(`League ${league.id}, season ${seasonId}: champion crowned.`);
  }
  return crowned(bracket.champion, bracket.finalist, bracket.whiff?.loser ?? null);
}

/**
 * The standings, from every week with results. Each player's sealed coin
 * for the last tiebreak is drawn once, here, with real randomness.
 * Playoff points never count as Season Points.
 */
async function standingsStep(league: FirebaseFirestore.DocumentSnapshot, seasonRef: FirebaseFirestore.DocumentReference, seasonId: string, members: string[], penalties: Record<string, number>) {
  const settledDocs = (await seasonRef.collection('weeks').get()).docs.filter((week) => week.get('results') && week.get('phase') !== 'playoff');
  const coins: Record<string, number> = {};
  for (const player of members) {
    const coinRef = seasonRef.collection('sealed').doc(`coin_${player}`);
    const coin = await coinRef.get();
    if (coin.exists) {
      coins[player] = Number(coin.get('value'));
    } else {
      coins[player] = randomInt(1_000_000_000) / 1_000_000_000;
      await coinRef.set({ kind: 'coin', player, value: coins[player], revealAt: Timestamp.fromMillis(Date.UTC(2100, 0, 1)) });
    }
  }
  const rows = standingsFrom({
    members,
    weeks: settledDocs.map((week) => ({ results: week.get('results'), lines: week.get('lines') ?? [] })),
    coins,
    penalties,
  });
  await seasonRef
    .collection('standings')
    .doc('current')
    .set({ rows: rows.map(({ coin: _coin, ...row }) => row), asOf: FieldValue.serverTimestamp() });
  console.log(`League ${league.id}, season ${seasonId}: standings for ${rows.length} players.`);
  return rows;
}
