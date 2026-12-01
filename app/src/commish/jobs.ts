/**
 * When the league's GitHub jobs last ran (the commish's request,
 * 2026-12-01), for Commish tools: each job stamps its last run for the
 * league, and the commish sees how long ago, and whether that's on time.
 * GitHub often runs scheduled jobs late, so "on time" allows for it.
 */

export const JOBS = [
  { key: 'alerts', name: 'Alerts', workflow: 'Send alerts', every: 10 },
  { key: 'results', name: 'Weekly results', workflow: 'Settle the weeks', every: 60 },
  { key: 'schedule', name: 'Schedule', workflow: 'Keep the season calendar', every: 60 },
] as const;

export type JobKey = (typeof JOBS)[number]['key'];
export type JobHealth = 'ok' | 'late' | 'stalled' | 'never';

/** "just now", "12 min ago", "2 h 5 min ago", "3 days ago". */
export function agoWords(at: number, now: number): string {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} h ${minutes % 60} min ago` : `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

/** On time, late or stalled, for a job meant to run every `every` minutes: the every-10-minutes one gets half an hour, an hourly one an hour and a half. */
export function jobHealth(lastRun: number | null, every: number, now: number): JobHealth {
  if (lastRun === null) return 'never';
  const minutes = (now - lastRun) / 60_000;
  const onTime = every <= 10 ? 30 : 90;
  if (minutes <= onTime) return 'ok';
  return minutes <= onTime * (every <= 10 ? 3 : 2) ? 'late' : 'stalled';
}
