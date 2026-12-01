import { useRef, useState } from 'preact/hooks';
import type { CarParts } from '../art/car/draw.ts';
import { CarArt } from '../art/car/CarArt.tsx';
import { useAll, useDoc } from '../data/hooks.ts';
import type { Me } from '../data/identity.ts';
import { playSeasonOf, type LeagueSeason } from '../practice/play.ts';
import { weeklyRecap, type Recap, type RecapWeek } from '../recap/model.ts';
import { drawRecap } from '../reel/recap.ts';
import { recall, remember } from '../storage.ts';
import { Reel } from './Reel.tsx';
import './recap.css';

interface PlayerDoc {
  displayName?: string;
  car?: Partial<CarParts>;
  rank?: string | null;
  rankHistory?: { season: string; period: string; points: number }[];
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));
const keyOf = (me: Me, season: string, period: string) => `tcl.recap.${me.league}.${me.player}.${season}.${period}`;

/**
 * The weekly recap (the commish's request, 2026-12-01): once a week settles,
 * on its Monday, a banner on Game Day opens a few cards to swipe through:
 * your result, the MVP, your biggest points leak and this week's opponent.
 * Share makes them one picture for the group chat. Closing it puts it away
 * for that week on this phone.
 */
export function WeekRecap(props: { me: Me; now: number }) {
  const leaguePath = `leagues/${props.me.league}`;
  const league = useDoc<LeagueSeason>(leaguePath);
  const seasonId = playSeasonOf(league.data);
  const weeks = useAll<Omit<RecapWeek, 'id'>>(seasonId ? `${leaguePath}/seasons/${seasonId}/weeks` : null);
  const players = useAll<PlayerDoc>(`${leaguePath}/players`);
  const [open, setOpen] = useState(false);
  const [put, setPut] = useState<string | null>(null);

  if (!seasonId || weeks.loading || players.loading) return null;
  const player = (id: string) => players.docs.find((found) => found.id === id)?.data;
  const recap = weeklyRecap({
    me: props.me.player,
    seasonId,
    weeks: weeks.docs.map((found) => ({ ...found.data, id: found.id })),
    now: props.now,
    name: (id) => (id === 'HOUSE' ? 'The House' : (player(id)?.displayName ?? 'a former player')),
    history: (id) => player(id)?.rankHistory,
  });
  if (!recap) return null;
  const key = keyOf(props.me, seasonId, recap.period);
  if (put === key || recall(key)) return null;

  const close = () => {
    remember(key, String(props.now));
    setOpen(false);
    setPut(key);
  };

  return (
    <>
      <section class="recap-banner" aria-labelledby="recap-banner-title">
        <div>
          <h2 id="recap-banner-title">Week {recap.week} recap</h2>
          <p>{recap.result.headline}. Swipe through your week.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
      </section>
      {open && <RecapCards me={props.me} recap={recap} player={player} onClose={close} />}
    </>
  );
}

function RecapCards(props: { me: Me; recap: Recap; player: (id: string) => PlayerDoc | undefined; onClose: () => void }) {
  const { recap } = props;
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [sharing, setSharing] = useState(false);
  const mine = props.player(props.me.player);
  const carOf = (id: string | null | undefined) => (id ? (props.player(id)?.car ?? null) : null);

  const cards = [
    {
      id: 'result',
      label: 'Your result',
      body: (
        <>
          <CarArt parts={mine?.car} rank={mine?.rank} bare class="recap-car" />
          <h3>{recap.result.headline}</h3>
          {recap.result.score && <p class="recap-big">{recap.result.score}</p>}
          {recap.result.seasonPoints !== null && <p class="recap-fine">{signed(recap.result.seasonPoints)} Season Points</p>}
        </>
      ),
    },
    ...(recap.mvp
      ? [
          {
            id: 'mvp',
            label: 'MVP of the week',
            body: (
              <>
                <CarArt parts={carOf(recap.mvp.players[0])} rank={props.player(recap.mvp.players[0]!)?.rank} bare class="recap-car" />
                <h3>{recap.mvp.names}</h3>
                {recap.mvp.points !== null && <p class="recap-big">{signed(recap.mvp.points)}</p>}
                <p class="recap-fine">{recap.mvp.you ? "That's you. The league's best week." : 'The best week in the league.'}</p>
              </>
            ),
          },
        ]
      : []),
    ...(recap.leak
      ? [
          {
            id: 'leak',
            label: 'Your biggest leak',
            body: (
              <>
                <p class="recap-big" data-clean={recap.leak.kind === null || undefined}>
                  {recap.leak.kind === null ? '0' : `−${recap.leak.points}`}
                </p>
                <p class="recap-text">{recap.leak.text}</p>
              </>
            ),
          },
        ]
      : []),
    {
      id: 'next',
      label: 'Next up',
      body: (
        <>
          {recap.next.opponent && <CarArt parts={carOf(recap.next.opponent)} rank={props.player(recap.next.opponent)?.rank} bare class="recap-car" />}
          <h3>{recap.next.text}</h3>
          {recap.next.odds !== null && (
            <>
              <p class="recap-odds" aria-hidden="true">
                <span style={{ transform: `scaleX(${recap.next.odds.toFixed(3)})` }} />
              </p>
              <p class="recap-fine">{Math.round(recap.next.odds * 100)}% to win, from both sides' recent weeks</p>
            </>
          )}
        </>
      ),
    },
  ];

  const go = (index: number) => {
    const element = track.current;
    if (element) element.scrollTo({ left: index * element.clientWidth, behavior: 'smooth' });
  };

  return (
    <>
      <div class="recap" role="dialog" aria-modal="true" aria-labelledby="recap-title">
        <div class="recap-sheet">
          <h2 id="recap-title">Week {recap.week} recap</h2>
          <div
            ref={track}
            class="recap-track"
            onScroll={(event) => {
              const element = event.currentTarget;
              setAt(Math.round(element.scrollLeft / Math.max(1, element.clientWidth)));
            }}
          >
            {cards.map((card, index) => (
              <section class="recap-card" data-card={card.id} data-outcome={card.id === 'result' ? recap.result.outcome : undefined} aria-label={card.label} data-here={index === at || undefined}>
                <p class="recap-kicker">{card.label}</p>
                {card.body}
              </section>
            ))}
          </div>
          <div class="recap-dots">
            {cards.map((card, index) => (
              <button type="button" aria-label={card.label} aria-current={index === at || undefined} onClick={() => go(index)} />
            ))}
          </div>
          <div class="recap-actions">
            <button type="button" class="btn" onClick={() => setSharing(true)}>
              Share
            </button>
            <button type="button" class="btn btn-second" onClick={props.onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
      {sharing && (
        <Reel
          title={`Your Week ${recap.week} recap`}
          text={recap.text}
          file="tier-c-recap.png"
          draw={() => drawRecap(recap, { league: props.me.leagueName, name: mine?.displayName ?? 'You', car: mine?.car ?? null, mvpCar: carOf(recap.mvp?.players[0]), nextCar: carOf(recap.next.opponent) })}
          onClose={() => setSharing(false)}
        />
      )}
    </>
  );
}
