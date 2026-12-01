import { useDoc, useNow } from '../data/hooks.ts';
import type { Me } from '../data/identity.ts';
import { JOBS, agoWords, jobHealth, type JobHealth, type JobKey } from '../commish/jobs.ts';

const HEALTH_WORDS: Record<JobHealth, string> = { ok: 'on time', late: 'running late', stalled: 'not running', never: 'not run yet' };

/**
 * Commish tools, when the league's GitHub jobs last ran (the commish's
 * request, 2026-12-01): alerts, weekly results and the schedule, each with
 * how long ago and whether that's on time. GitHub runs scheduled jobs late
 * sometimes; when one is, the card says how to start it by hand.
 */
export function CommishJobs(props: { me: Me }) {
  const now = useNow(60_000);
  const status = useDoc<Partial<Record<JobKey, number>>>(`leagues/${props.me.league}/status/jobs`);
  if (status.loading) return null;
  const rows = JOBS.map((job) => {
    const at = typeof status.data?.[job.key] === 'number' ? status.data[job.key]! : null;
    return { ...job, at, health: jobHealth(at, job.every, now) };
  });
  const behind = rows.filter((row) => row.health === 'late' || row.health === 'stalled');
  return (
    <section class="panel commish-jobs" aria-labelledby="commish-jobs-title">
      <h2 id="commish-jobs-title">League jobs</h2>
      <ul class="jobs-list">
        {rows.map((row) => (
          <li data-health={row.health}>
            <span class="jobs-dot" aria-hidden="true" />
            <span class="jobs-name">
              {row.name}
              <small>{row.workflow}</small>
            </span>
            <span class="jobs-ago">
              {row.at === null ? 'Not run yet' : agoWords(row.at, now)}
              <span class="sr-only">, {HEALTH_WORDS[row.health]}</span>
            </span>
          </li>
        ))}
      </ul>
      {behind.length > 0 && <p class="fine-print">GitHub runs these late sometimes. To start one now: on GitHub, open Actions, choose {behind[0]!.workflow}, then Run workflow.</p>}
    </section>
  );
}
