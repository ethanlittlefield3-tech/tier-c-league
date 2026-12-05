import { useEffect, useRef, useState } from 'preact/hooks';
import type { CarParts } from '../car/draw.ts';
import { stillMotion } from '../../ui/parts.tsx';
import type { Car3d } from './stage.ts';
import type { Style } from './style.ts';
import { recall } from '../../storage.ts';

/**
 * The car in 3D, for the Garage's 3D view (beta). It fetches the 3D code
 * only when it first shows, as a piece of its own, and tells the Garage when
 * it's drawn (`onReady`) or when this phone can't draw in 3D (`onFail`), so
 * the 2D car can stay. `swap` is the Garage's last swap move, counted by `n`.
 */
export function Car3D(props: { parts: CarParts; swap: { kind: string; n: number }; onReady: () => void; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const car = useRef<Car3d | null>(null);
  const [ready, setReady] = useState(false);
  const shown = useRef(props.swap.n);
  const latest = useRef(props.parts);
  latest.current = props.parts;

  useEffect(() => {
    let gone = false;
    import('./stage.ts')
      .then(({ mountCar3d }) => {
        if (gone || !host.current) return;
        car.current = mountCar3d(host.current, latest.current, { still: stillMotion(), style: (recall('tcl.garage.3d.style') as Style | null) ?? 'showroom' });
        setReady(true);
        props.onReady();
      })
      .catch(() => {
        if (!gone) props.onFail();
      });
    return () => {
      gone = true;
      car.current?.dispose();
      car.current = null;
    };
  }, []);

  useEffect(() => {
    if (!car.current) return;
    const swap = props.swap.n !== shown.current ? props.swap.kind : undefined;
    shown.current = props.swap.n;
    car.current.show(props.parts, swap);
  }, [JSON.stringify(props.parts), props.swap.n, ready]);

  // Like the 2D turntable, it's a control: drag or arrow keys turn it, a tap or Enter spins it.
  return <div ref={host} class="garage-3d" data-ready={ready} tabIndex={0} role="button" aria-label="Turn your car in 3D" />;
}
