import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import firebase from 'firebase/compat/app';
import { MON2, SAT2, SUN2, TUE2, asJob, assertFails, assertSucceeds, dev1, dev2, dev3, now, season, seedLeague, startEmulator, stopEmulator, stranger, type Db } from './harness.ts';

beforeAll(startEmulator);
afterAll(stopEmulator);

// The tests run 6 hours into Wednesday of Week 2. Monday has locked; each
// test that needs Monday's window open moves its lock into the future first.
const HOUR = 3_600_000;
const inHours = (hours: number) => firebase.firestore.Timestamp.fromMillis(Date.now() + hours * HOUR);
const goalPath = (player: string, period = 'w02') => `${season}/weekly/${player}_${period}`;
const goal = (player: string, extra: Record<string, unknown> = {}) => ({ player, period: 'w02', monday: MON2, sunday: SUN2, text: 'Run 15 miles this week', done: false, setAt: now(), updatedAt: now(), ...extra });
const mondayOpen = () => asJob((db) => db.doc(`${season}/calendar/${MON2}`).update({ lock: inHours(6) }));
const mondayShut = () => asJob((db) => db.doc(`${season}/calendar/${MON2}`).update({ lock: inHours(-1) }));
const sundayShut = () => asJob((db) => db.doc(`${season}/calendar/${SUN2}`).update({ lock: inHours(-1) }));
const write = (db: Db, player: string, extra: Record<string, unknown> = {}) => db.doc(goalPath(player)).set(goal(player, extra));
const tick = (db: Db, player: string, done: boolean) => db.doc(goalPath(player)).update({ done, updatedAt: now() });

describe('The weekly goal (ruling R64)', () => {
  beforeEach(seedLeague);

  it("Each player writes their own, from Monday until Monday locks at noon on Tuesday; nobody writes anyone else's", async () => {
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2'));
    await assertFails(write(dev2(), 'p3'));
    await assertFails(write(stranger(), 'p3'));
  });

  it("Once Monday locks there's no new weekly goal, and the words can't change; it can still be ticked", async () => {
    await assertFails(write(dev2(), 'p2'));
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2'));
    await assertSucceeds(dev2().doc(goalPath('p2')).update({ text: 'Run 20 miles this week', updatedAt: now() }));
    await mondayShut();
    await assertFails(dev2().doc(goalPath('p2')).update({ text: 'Run 1 mile', updatedAt: now() }));
    await assertSucceeds(tick(dev2(), 'p2', true));
  });

  it('It is ticked done, or back, any time until Sunday locks at noon on Monday; then it stands', async () => {
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2'));
    await assertSucceeds(tick(dev2(), 'p2', true));
    await assertSucceeds(tick(dev2(), 'p2', false));
    await assertSucceeds(tick(dev2(), 'p2', true));
    await assertFails(tick(dev3(), 'p2', false));
    await sundayShut();
    await assertFails(tick(dev2(), 'p2', false));
  });

  it("The words are 1 to 80 characters, saved as the app saves them: the week's own Monday and Sunday, and nothing else", async () => {
    await mondayOpen();
    await assertFails(write(dev2(), 'p2', { text: '' }));
    await assertFails(write(dev2(), 'p2', { text: 'x'.repeat(81) }));
    await assertFails(write(dev2(), 'p2', { monday: TUE2 }));
    await assertFails(write(dev2(), 'p2', { sunday: SAT2 }));
    await assertFails(write(dev2(), 'p2', { extra: true }));
    await assertFails(write(dev2(), 'p2', { done: 'yes' }));
    await assertFails(dev2().doc(goalPath('p2', 'w03')).set(goal('p2')));
    await assertSucceeds(write(dev2(), 'p2', { text: 'x'.repeat(80) }));
  });

  it("Everyone in the league can see each other's weekly goals; nobody else can", async () => {
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2'));
    await assertSucceeds(dev3().doc(goalPath('p2')).get());
    await assertSucceeds(dev1().doc(goalPath('p2')).get());
    await assertFails(stranger().doc(goalPath('p2')).get());
  });
});

describe('Receipts on a weekly goal (ruling R64)', () => {
  beforeEach(seedLeague);

  /** Asking for receipts on a weekly goal, as the app does: on the week's Sunday, with one of your 3 slots. */
  async function ask(db: Db, by: string, target: string, date = SUN2) {
    const calendar = await db.doc(`${season}/calendar/${date}`).get();
    const id = `${target}_${date}_weekly`;
    const slotId = `w02_${by}_1`;
    const deadline = Date.now() < calendar.get('sixPm').toMillis() ? calendar.get('end') : calendar.get('nextEnd');
    const batch = db.batch();
    batch.set(db.doc(`${season}/receipts/${id}`), { target, date, square: 'weekly', by, slot: slotId, requestedAt: now(), deadline, proofAt: null, backedDownAt: null });
    batch.set(db.doc(`${season}/receiptSlots/${slotId}`), { receipt: id });
    return batch.commit();
  }

  it('Anyone can ask for proof of a weekly goal ticked done, any time in the week until Sunday locks', async () => {
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2', { done: true }));
    await assertSucceeds(ask(dev3(), 'p3', 'p2'));
  });

  it("Not one that isn't ticked, not your own, and only on the week's Sunday", async () => {
    await mondayOpen();
    await assertSucceeds(write(dev2(), 'p2'));
    await assertFails(ask(dev3(), 'p3', 'p2'));
    await assertSucceeds(tick(dev2(), 'p2', true));
    await assertFails(ask(dev2(), 'p2', 'p2'));
    await assertFails(ask(dev3(), 'p3', 'p2', SAT2));
    await sundayShut();
    await assertFails(ask(dev3(), 'p3', 'p2'));
  });
});
