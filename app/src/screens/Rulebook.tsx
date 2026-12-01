import { useState } from 'preact/hooks';
import { RULEBOOK } from '../rules/rulebook.ts';
import { Back, Heading } from '../ui/parts.tsx';
import './rulebook.css';

/** The groups and rules that hold every word searched for, case aside. */
export function searchRules(query: string): { title: string; rules: string[] }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return RULEBOOK.map((group) => ({ title: group.title, rules: [...group.rules] }));
  return RULEBOOK.map((group) => ({
    title: group.title,
    rules: group.title.toLowerCase().includes(words.join(' ')) ? [...group.rules] : group.rules.filter((rule) => words.every((word) => rule.toLowerCase().includes(word))),
  })).filter((group) => group.rules.length > 0);
}

/**
 * The rulebook (the commish's request, 2026-12-01): every rule of the game,
 * in plain English, from the same tests that prove the engine follows them.
 * Search finds a rule by any of its words; each group opens with a tap.
 */
export function Rulebook(props: { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const groups = searchRules(query);
  const searching = query.trim().length > 0;
  const count = groups.reduce((sum, group) => sum + group.rules.length, 0);
  return (
    <main class="screen rulebook">
      <div class="screen-body">
        <Back onBack={props.onBack} />
        <Heading>Rulebook</Heading>
        <p class="lead">Every rule of the game, from the tests that prove the app follows them.</p>
        <div class="rulebook-search">
          <label for="rulebook-search" class="sr-only">
            Search the rules
          </label>
          <input id="rulebook-search" type="search" placeholder="Search: demolition, rest day, beers…" value={query} onInput={(event) => setQuery(event.currentTarget.value)} autoComplete="off" />
          <p class="rulebook-count" role="status">
            {searching ? `${count} rule${count === 1 ? '' : 's'} found` : `${groups.length} topics`}
          </p>
        </div>
        <div class="rulebook-groups">
          {groups.map((group) => (
            <details class="rulebook-group" open={searching} key={`${group.title}-${searching}`}>
              <summary>
                <span>{group.title}</span>
                <small>{group.rules.length}</small>
              </summary>
              <ul>
                {group.rules.map((rule) => (
                  <li>{rule}</li>
                ))}
              </ul>
            </details>
          ))}
          {groups.length === 0 && <p class="panel-text">No rule has all of those words. Try fewer.</p>}
        </div>
      </div>
    </main>
  );
}
