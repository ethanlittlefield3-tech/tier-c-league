import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { asJob, assertFails, assertSucceeds, auditEntry, dev1, dev2, dev3, league, season, seedLeague, startEmulator, stopEmulator, stranger, visitor, type Db } from './harness.ts';

beforeAll(startEmulator);
afterAll(stopEmulator);
beforeEach(seedLeague);

const roster = (player: string) => `${season}/roster/${player}`;

describe('Goals for the season', () => {
  it("Everyone in the league can see every player's goals", async () => {
    const mine = await assertSucceeds(dev2().doc(roster('p2')).get());
    expect(mine.data()?.goals?.mind?.text).toBe('Read 20 pages');
    await assertSucceeds(dev2().doc(roster('p1')).get());
    await assertSucceeds(dev3().collection(`${season}/roster`).get());
  });

  it('Someone outside the league cannot see anyone\'s goals', async () => {
    await assertFails(stranger().doc(roster('p2')).get());
    await assertFails(stranger().collection(`${season}/roster`).get());
    await assertFails(visitor().doc(roster('p2')).get());
  });

  it('Before the draft opens, nobody can set or change goals from a phone, the commish included', async () => {
    // Goals a player could set during the draft, so the only thing missing is the draft.
    await asJob((db) => db.doc(roster('p3')).delete());
    const goals = { mind: { text: 'Nap', version: 1 }, body: { text: 'Nap', version: 1 }, wildcard: { text: 'Nap', version: 1 } };
    await assertFails(dev3().doc(roster('p3')).set({ goals }));
    await assertFails(dev1().doc(roster('p3')).set({ goals }));
    await assertFails(dev2().doc(roster('p9')).set({ goals }));
    await assertFails(dev2().doc(roster('p2')).delete());
  });
});

/** The commish changes a player's goals, with an entry in the league log, in one save. */
function edit(db: Db, player: string, goals: Record<string, unknown>, options: { audit?: boolean; target?: string; extra?: Record<string, unknown> } = {}) {
  const id = `a-goals-${Math.random()}`;
  const batch = db.batch();
  batch.set(db.doc(roster(player)), { goals, audit: id, ...options.extra });
  if (options.audit !== false) batch.set(db.doc(`${league}/audit/${id}`), auditEntry('goals.edit', options.target ?? `roster/${player}`));
  return batch.commit();
}

// Maya's goals with the Body goal swapped: a new version for the new words, the same for the rest.
const swapped = { mind: { text: 'Read 20 pages', version: 1 }, body: { text: 'A swim', version: 2 }, wildcard: { text: 'No vaping', version: 1 } };

describe('The commish changing goals during the season', () => {
  it('The commish changes a player\'s goals during the season, with an entry in the league log', async () => {
    await assertSucceeds(edit(dev1(), 'p2', swapped));
  });

  it('Only the commish, and only with the league log entry naming the player', async () => {
    await assertFails(edit(dev2(), 'p2', swapped));
    await assertFails(edit(dev1(), 'p2', swapped, { audit: false }));
    await assertFails(edit(dev1(), 'p2', swapped, { target: 'roster/p3' }));
  });

  it('Changed words get a new version, as in the draft; words kept keep theirs; a goal is 1 to 60 characters; nothing else changes', async () => {
    await assertFails(edit(dev1(), 'p2', { ...swapped, body: { text: 'A swim', version: 1 } }));
    await assertFails(edit(dev1(), 'p2', { ...swapped, mind: { text: 'Read 20 pages', version: 2 } }));
    await assertFails(edit(dev1(), 'p2', { ...swapped, body: { text: '', version: 2 } }));
    await assertFails(edit(dev1(), 'p2', { ...swapped, body: { text: 'x'.repeat(61), version: 2 } }));
    await assertFails(edit(dev1(), 'p2', { mind: swapped.mind, body: swapped.body }));
    await assertFails(edit(dev1(), 'p2', swapped, { extra: { approved: true } }));
  });

  it('Only while the season is on: not before it starts, and not once it is over', async () => {
    await asJob((db) => db.doc(season).update({ status: 'setup' }));
    await assertFails(edit(dev1(), 'p2', swapped));
    await asJob((db) => db.doc(season).update({ status: 'finished' }));
    await assertFails(edit(dev1(), 'p2', swapped));
  });

  it('The commish can also give goals to a player who has none yet', async () => {
    await asJob((db) => db.doc(roster('p3')).delete());
    const fresh = { mind: { text: 'A course lesson', version: 1 }, body: { text: 'A run', version: 1 }, wildcard: { text: 'Call family', version: 1 } };
    await assertSucceeds(edit(dev1(), 'p3', fresh));
  });
});
