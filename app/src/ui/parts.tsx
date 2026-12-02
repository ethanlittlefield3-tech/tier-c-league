// Small pieces the screens share: a heading that takes the focus, a Back
// button, and a text field with its label, help and error.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

/** A screen's heading takes the focus when it appears, so a screen reader says where you are. */
export function Heading(props: { children: ComponentChildren }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={heading} tabIndex={-1}>
      {props.children}
    </h1>
  );
}

export function Back(props: { onBack: () => void }) {
  return (
    <button class="back" type="button" onClick={props.onBack}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 3 5 8l5 5" />
      </svg>
      Back
    </button>
  );
}

/** One text field with its label, a line of help, and room for what went wrong. */
export function Field(props: {
  id: string;
  label: string;
  value: string;
  onInput: (value: string) => void;
  help?: string;
  error?: string | null;
  code?: boolean;
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  /** Keep the label for screen readers only, when a heading right above already says it. */
  hideLabel?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (props.autoFocus) input.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div class="field">
      <label for={props.id} class={props.hideLabel ? 'sr-only' : undefined}>
        {props.label}
      </label>
      <input
        ref={input}
        id={props.id}
        class={props.code ? 'field-code' : undefined}
        type="text"
        value={props.value}
        onInput={(event) => props.onInput(event.currentTarget.value)}
        placeholder={props.placeholder}
        maxLength={props.maxLength}
        autocomplete="off"
        autocorrect="off"
        autocapitalize={props.code ? 'characters' : 'words'}
        spellcheck={false}
        enterkeyhint="go"
        aria-invalid={props.error ? 'true' : undefined}
        aria-describedby={`${props.id}-notes`}
      />
      <div id={`${props.id}-notes`}>
        {props.error ? (
          <p class="field-error" role="alert">
            {props.error}
          </p>
        ) : (
          props.help && <p class="field-help">{props.help}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Waiting for a screen's data (the commish's request, 2026-12-01): the
 * screen's outline as faint cards, with a light sweeping across them, in
 * place of a spinner. `compact` is two short bars, inside a panel.
 */
export function Loading(props: { label?: string; compact?: boolean; class?: string }) {
  return (
    <div class={`waiting skeleton${props.compact ? ' skeleton-compact' : ''}${props.class ? ` ${props.class}` : ''}`} aria-busy="true">
      <div class="skeleton-cards" aria-hidden="true">
        {props.compact ? (
          <>
            <span class="skeleton-card skeleton-bar" />
            <span class="skeleton-card skeleton-bar skeleton-short" />
          </>
        ) : (
          <>
            <span class="skeleton-card skeleton-tall" />
            <span class="skeleton-card" />
            <span class="skeleton-card skeleton-short" />
          </>
        )}
      </div>
      {props.label && (
        <p role="status" class="skeleton-label">
          {props.label}
        </p>
      )}
    </div>
  );
}

/** The phone asks for reduced motion. */
export const stillMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A number that rolls when it changes (the commish's request, 2026-12-01):
 * the old one slides away and the new one slides in, up when it rose and
 * down when it fell. Only transform and opacity move, and at rest it is just
 * the number.
 */
export function Rolling(props: { value: number; text: string; class?: string }) {
  const last = useRef({ value: props.value, text: props.text });
  const [was, setWas] = useState<{ text: string; dir: 'up' | 'down'; n: number } | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = { value: props.value, text: props.text };
    // With reduced motion there's no roll to show: the new number just takes the old one's place.
    if (props.value === before.value || stillMotion()) return;
    setWas((current) => ({ text: before.text, dir: props.value > before.value ? 'up' : 'down', n: (current?.n ?? 0) + 1 }));
    const done = setTimeout(() => setWas(null), 480);
    return () => clearTimeout(done);
  }, [props.value, props.text]);
  return (
    <span class={`roll${props.class ? ` ${props.class}` : ''}`} data-dir={was?.dir}>
      <span class="roll-now" key={`now-${was?.n ?? 0}`}>
        {props.text}
      </span>
      {was && (
        <span class="roll-was" aria-hidden="true" key={`was-${was.n}`}>
          {was.text}
        </span>
      )}
    </span>
  );
}
