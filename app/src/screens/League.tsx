import { useState } from 'preact/hooks';
import { Loading, Rolling } from '../ui/parts.tsx';
import { CarArt } from '../art/car/CarArt.tsx';
import type { CarParts } from '../art/car/draw.ts';
import { RankBadge } from '../art/RankBadge.tsx';
import { HOUSE, RANK_NAMES, houseSide, nemesisOf, recordText, weekOdds, type Rank, type Rival } from '@tcl/engine';
import { useAll, useDoc, useNow, useWhere } from '../data/hooks.ts';
import type { CalDay } from '../today/kit.ts';
import { useWeekBoard, type BoardWeekDoc } from './useWeekBoard.ts';
import { PlayerCard } from './PlayerCard.tsx';
import { Schedule, type WeekDoc } from './Schedule.tsx';
import { BadgesPanel } from './Badges.tsx';
import { RankPanel, type RankEntry } from './Rank.tsx';
import { Playoffs } from './Playoffs.tsx';
import { TrophyCase } from './Trophies.tsx';
import type { Me } from '../data/identity.ts';
import { seasonDates } from '../today/model.ts';
import './feed.css';
import './league.css';
import { playSeasonOf } from '../practice/play.ts';

interface Row {
  player: string;
  rank: number;
  seasonPoints: number;
  beers: number;
  perfectDays: number;
  tieBreak: 'headToHead' | 'beers' | 'perfectDays' | 'coinFlip' | null;
}

/** Why a player is ahead on level points, in a few words under their name. */
const TIEBREAK: Record<string, string> = {
  headToHead: 'Tie: head-to-head',
  beers: 'Tie: fewer beers',
  perfectDays: 'Tie: perfect days',
  coinFlip: 'Tie: coin flip',
};

function Notice(props: { title: string; children: string }) {
  return (
    <section class="today-notice">
      <h2>{props.title}</h2>
      <p>{props.children}</p>
    </section>
  );
}

/**
 * League (SCOPE.md, "Screens"): the standings, with each player's rank
 * emblem and a card a tap away, then the schedule, one week at a time. The
 * standings come from the weekly job, once each week settles at noon on the
 * Monday after.
 */
export function League(props: { me: Me; onPlayer?: (player: string) => void }) {
  const now = useNow();
  const leaguePath = `leagues/${props.me.league}`;
  const league = useDoc<{ season?: string | null; banner?: { player: string; season: string } | null }>(leaguePath);
  // The practice week while one is on (the commish's request, 2026-11-28).
  const seasonId = playSeasonOf(league.data);
  const seasonPath = seasonId ? `${leaguePath}/seasons/${seasonId}` : null;
  const season = useDoc<{ timeZone: string; kickoff?: string; regularWeeks: number; playoffs?: string; par?: number }>(seasonPath);
  const bracket = useDoc<{ champion?: string | null }>(seasonPath ? `${seasonPath}/playoffs/bracket` : null);
  const standings = useDoc<{ rows?: Row[] }>(seasonPath ? `${seasonPath}/standings/current` : null);
  const weeks = useAll<WeekDoc>(seasonPath ? `${seasonPath}/weeks` : null);
  const players = useAll<{
    displayName?: string;
    car?: Partial<CarParts>;
    rivals?: Record<string, Rival>;
    stickers?: Partial<Record<string, { until?: unknown }>>;
    rank?: Rank;
    rankHistory?: RankEntry[];
    badges?: Record<string, unknown>;
    badgeProgress?: Record<string, [number, number]>;
  }>(`${leaguePath}/players`);
  // The standings panel's tabs: the table, your badges, and your rank.
  const [view, setView] = useState<'standings' | 'badges' | 'rank'>('standings');
  const [card, setCard] = useState<string | null>(null);
  const dates = season.data ? seasonDates(now, season.data) : null;
  const today = useDoc<{ period: string; date: string; week: number; dayIndex: number }>(seasonPath && dates ? `${seasonPath}/calendar/${dates.today}` : null);
  // This week's matches, live (the commish's request, 2026-12-01): everyone's week, scored as Game Day scores it.
  const thisWeek = weeks.docs.find((found) => found.id === today.data?.period)?.data ?? null;
  const live = !!thisWeek && !thisWeek.results;
  const weekDays = useWhere<CalDay>(seasonPath && live ? `${seasonPath}/calendar` : null, 'period', today.data?.period ?? null);
  const board = useWeekBoard({
    seasonPath: live ? seasonPath : null,
    leaguePath,
    week: live ? (thisWeek as unknown as BoardWeekDoc) : null,
    days: weekDays.docs.map((found) => found.data),
    par: season.data?.par ?? 3,
    now,
    timeZone: season.data?.timeZone ?? 'America/New_York',
    today: dates?.today,
  });
  const bye = (thisWeek?.pairs ?? []).flatMap((pair) => (pair.a === HOUSE ? [pair.b] : pair.b === HOUSE ? [pair.a] : []));
  const liveScores = live && !board.loading && board.ids.length > 0 ? { totals: board.totals, house: houseSide(board.ids.filter((id) => !bye.includes(id)).map((id) => board.totals[id] ?? { points: 0, beers: 0 })) } : null;

  if (league.loading || season.loading || weeks.loading) {
    return <Loading label="Getting the league" class="today-waiting" />;
  }
  if (!seasonId) return <Notice title="No season yet">Your commish sets up the season. The standings start once the first week settles.</Notice>;

  const name = (player: string) => (player === 'HOUSE' ? 'The House' : player === props.me.player ? 'You' : (players.docs.find((found) => found.id === player)?.data.displayName ?? 'Player'));
  const sorted = [...weeks.docs].sort((a, b) => a.data.week - b.data.week);
  const record = (player: string) => {
    const tally = { win: 0, draw: 0, loss: 0 };
    for (const week of sorted) {
      const result = week.data.results?.[player];
      if (result && result.outcome !== 'none') tally[result.outcome] += 1;
    }
    return `${tally.win}–${tally.draw}–${tally.loss}`;
  };
  const rows = standings.data?.rows ?? [];
  const lookOf = (player: string) => players.docs.find((found) => found.id === player)?.data;
  // Your all-time record against each player you have met, most meetings first.
  const myRivals = players.docs.find((found) => found.id === props.me.player)?.data.rivals ?? {};
  const nemesis = nemesisOf(myRivals);
  const rivals = Object.entries(myRivals).sort(([a, x], [b, y]) => y.win + y.draw + y.loss - (x.win + x.draw + x.loss) || name(a).localeCompare(name(b)));
  const skull = (
    <span class="nemesis" role="img" aria-label="your nemesis" title="Your nemesis">
      💀
    </span>
  );

  return (
    <div class="league">
      {/* The schedule first, then the standings (the commish's request, 2026-12-02). */}
      <Schedule
        weeks={weeks.docs}
        currentPeriod={today.data?.period ?? null}
        kickoff={season.data?.kickoff ?? null}
        me={props.me.player}
        name={name}
        odds={(pair, week) => weekOdds(lookOf(pair.a)?.rankHistory, lookOf(pair.b)?.rankHistory, seasonId, week)}
        live={liveScores}
      />

      <section class="panel league-panel" aria-labelledby="standings-title">
        <h2 id="standings-title" class="sr-only">
          Standings
        </h2>
        <div class="league-tabs" role="tablist" aria-label="Standings, badges and rank">
          {(
            [
              ['standings', 'Standings'],
              ['badges', 'Badges'],
              ['rank', 'Rank'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`league-tab-${id}`} aria-selected={view === id} aria-controls={`league-view-${id}`} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
        {view === 'standings' && (
          <div role="tabpanel" id="league-view-standings" aria-labelledby="league-tab-standings">
            {rows.length === 0 ? (
              <>
                <p class="panel-text">The standings start once Week 1 settles, at noon on the Monday after it ends.</p>
                <div class="league-people" role="group" aria-label="Everyone in the league">
                  {players.docs
                    .filter((found) => found.id !== props.me.player)
                    .map((found) => (
                      <button key={found.id} type="button" class="feed-chip" onClick={() => setCard(found.id)}>
                        {found.data.displayName ?? 'Player'}
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <table class="standings">
                <thead>
                  <tr>
                    <th scope="col">
                      <span class="sr-only">Place</span>
                    </th>
                    <th scope="col">Player</th>
                    <th scope="col" class="num">
                      <abbr title="Season Points">Pts</abbr>
                    </th>
                    <th scope="col" class="num">
                      <abbr title="Wins, draws and losses">W–D–L</abbr>
                    </th>
                    <th scope="col" class="num">
                      <abbr title="Beers this season">Beers</abbr>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr data-me={row.player === props.me.player} data-place={row.rank <= 3 ? row.rank : undefined}>
                      <td class="standings-rank">{row.rank}</td>
                      <td class="standings-who">
                        <span class="standings-line">
                          {lookOf(row.player)?.rank ? <RankBadge rank={lookOf(row.player)!.rank!} class="standings-rank-badge" /> : <span class="standings-rank-badge standings-unranked" aria-hidden="true" />}
                          <CarArt parts={lookOf(row.player)?.car} stickers={lookOf(row.player)?.stickers} rank={lookOf(row.player)?.rank} bare class="standings-car" />
                          <span class="standings-id">
                            <span class="standings-name-line">
                              <button type="button" class="standings-name" aria-label={`${name(row.player)}, ${lookOf(row.player)?.rank ? RANK_NAMES[lookOf(row.player)!.rank!] : 'unranked'}`} onClick={() => setCard(row.player)}>
                                {name(row.player)}
                              </button>
                              {row.player === nemesis && skull}
                            </span>
                            {row.tieBreak && <span class="standings-tie">{TIEBREAK[row.tieBreak]}</span>}
                          </span>
                        </span>
                      </td>
                      <td class="num standings-points">
                        <Rolling value={row.seasonPoints} text={String(row.seasonPoints)} />
                      </td>
                      <td class="num">{record(row.player)}</td>
                      <td class="num">{row.beers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p class="standings-note">Pts: every point scored, +5 a 1v1 win, +2 a draw, and group play's bonuses.</p>
          </div>
        )}
        {view === 'badges' && (
          <div role="tabpanel" id="league-view-badges" aria-labelledby="league-tab-badges">
            <BadgesPanel earned={lookOf(props.me.player)?.badges ?? {}} progress={lookOf(props.me.player)?.badgeProgress} />
          </div>
        )}
        {view === 'rank' && (
          <div role="tabpanel" id="league-view-rank" aria-labelledby="league-tab-rank">
            <RankPanel rank={lookOf(props.me.player)?.rank ?? null} history={lookOf(props.me.player)?.rankHistory ?? []} />
          </div>
        )}
      </section>

      {seasonPath && <Playoffs league={props.me.league} seasonPath={seasonPath} me={props.me.player} name={name} banner={league.data?.banner ?? null} />}

      <TrophyCase me={props.me} name={name} playoffsPending={season.data && season.data.playoffs !== 'none' && !bracket.data?.champion ? seasonId : null} />

      <section class="panel league-panel" aria-labelledby="rivals-title">
        <h2 id="rivals-title">Your rivalries</h2>
        {rivals.length === 0 ? (
          <p class="panel-text">Your all-time record against each player shows here once a week you played them is final.</p>
        ) : (
          <ul class="rivals">
            {rivals.map(([player, rival]) => (
              <li key={player} data-nemesis={player === nemesis}>
                <CarArt parts={lookOf(player)?.car} stickers={lookOf(player)?.stickers} bare class="standings-car" />
                <span class="rivals-name">
                  {name(player)}
                  {player === nemesis && skull}
                </span>
                <span class="rivals-record" aria-label={`${rival.win} won, ${rival.draw} drawn, ${rival.loss} lost`}>
                  {recordText(rival)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p class="panel-text">Wins, draws and losses, every season. The skull marks your nemesis: whoever has beaten you most.</p>
      </section>

      {card && (
        <PlayerCard
          stats={(() => {
            const row = rows.find((each) => each.player === card) ?? null;
            const look = lookOf(card);
            return {
              name: card === props.me.player ? 'You' : name(card),
              rank: look?.rank ?? null,
              car: look?.car,
              stickers: look?.stickers,
              place: row?.rank ?? null,
              seasonPoints: row?.seasonPoints ?? null,
              record: record(card),
              perfectDays: row?.perfectDays ?? null,
              beers: row?.beers ?? null,
              badges: Object.keys(look?.badges ?? {}).length,
              rival: card === props.me.player ? null : (myRivals[card] ?? null),
            };
          })()}
          onDay={
            card === props.me.player
              ? undefined
              : () => {
                  const player = card;
                  setCard(null);
                  props.onPlayer?.(player);
                }
          }
          onClose={() => setCard(null)}
        />
      )}
    </div>
  );
}
