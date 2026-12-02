/**
 * The weekly goal (ruling R64): your own goal for the week, written from
 * Monday until Monday's day locks at noon on Tuesday, and ticked done any
 * time until Sunday's day locks. The rules check both windows against the
 * week's Monday and Sunday calendar documents.
 */
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { connect } from './firebase.ts';
import { trouble, type Me } from './identity.ts';

const goalRef = async (me: Me, season: string, period: string) => doc((await connect()).db, 'leagues', me.league, 'seasons', season, 'weekly', `${me.player}_${period}`);

/** Writes this week's goal, or changes its words while Monday is open. */
export async function saveWeekly(me: Me, season: string, input: { period: string; monday: string; sunday: string; text: string; isNew: boolean }): Promise<void> {
  try {
    const ref = await goalRef(me, season, input.period);
    const text = input.text.trim().slice(0, 80);
    if (input.isNew) await setDoc(ref, { player: me.player, period: input.period, monday: input.monday, sunday: input.sunday, text, done: false, setAt: serverTimestamp(), updatedAt: serverTimestamp() });
    else await updateDoc(ref, { text, updatedAt: serverTimestamp() });
  } catch (error) {
    throw trouble(error);
  }
}

/** Ticks this week's goal done, or back, until Sunday's day locks. */
export async function tickWeekly(me: Me, season: string, period: string, done: boolean): Promise<void> {
  try {
    await updateDoc(await goalRef(me, season, period), { done, updatedAt: serverTimestamp() });
  } catch (error) {
    throw trouble(error);
  }
}
