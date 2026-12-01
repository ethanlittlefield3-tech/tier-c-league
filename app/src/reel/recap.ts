/**
 * The weekly recap as a picture (the commish's request, 2026-12-01): your
 * week on one card for the group chat. `weeklyRecap` (recap/model.ts) picks
 * what goes on it; this paints it, in Telemetry's look.
 */
import type { CarParts } from '../art/car/draw.ts';
import type { Recap } from '../recap/model.ts';
import { BODY, DISPLAY, REEL_HEIGHT, REEL_WIDTH, carImage, fit } from './card.ts';

const signed = (value: number) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));
const OUTCOME_COLOUR: Record<Recap['result']['outcome'], string> = { win: '#4ee08a', draw: '#ffcf3f', loss: '#ff8a8a', none: '#5ee0ff' };

/** Paints the card as a PNG. */
export async function drawRecap(recap: Recap, who: { league: string; name: string; car: Partial<CarParts> | null; mvpCar: Partial<CarParts> | null; nextCar: Partial<CarParts> | null }): Promise<Blob> {
  await Promise.all([document.fonts.load(`italic 900 40px ${DISPLAY}`), document.fonts.load(`italic 800 40px ${DISPLAY}`)]).catch(() => undefined);
  const canvas = document.createElement('canvas');
  canvas.width = REEL_WIDTH;
  canvas.height = REEL_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas to draw on.');

  // Navy with Telemetry's faint cyan grid, and a glow behind the car.
  const sky = context.createLinearGradient(0, 0, 0, REEL_HEIGHT);
  sky.addColorStop(0, '#0c1a45');
  sky.addColorStop(1, '#03060f');
  context.fillStyle = sky;
  context.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);
  context.fillStyle = 'rgba(94, 224, 255, 0.05)';
  for (let x = 0; x < REEL_WIDTH; x += 54) context.fillRect(x, 0, 2, REEL_HEIGHT);
  for (let y = 0; y < REEL_HEIGHT; y += 54) context.fillRect(0, y, REEL_WIDTH, 2);
  const glow = context.createRadialGradient(540, 400, 30, 540, 400, 420);
  glow.addColorStop(0, 'rgba(31, 139, 255, 0.32)');
  glow.addColorStop(1, 'rgba(31, 139, 255, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, REEL_WIDTH, REEL_HEIGHT);

  // Corner brackets, like a viewfinder.
  context.strokeStyle = 'rgba(94, 224, 255, 0.55)';
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(40, 110);
  context.lineTo(40, 40);
  context.lineTo(110, 40);
  context.moveTo(REEL_WIDTH - 40, REEL_HEIGHT - 110);
  context.lineTo(REEL_WIDTH - 40, REEL_HEIGHT - 40);
  context.lineTo(REEL_WIDTH - 110, REEL_HEIGHT - 40);
  context.stroke();

  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = '#a7b5d9';
  context.font = `italic 800 34px ${DISPLAY}`;
  context.fillText(fit(context, who.league.toUpperCase(), 940), 540, 108);
  context.fillStyle = '#f5f9ff';
  context.font = `italic 900 96px ${DISPLAY}`;
  context.fillText(`WEEK ${recap.week}`, 540, 200);
  context.fillStyle = '#5ee0ff';
  context.font = `italic 900 40px ${DISPLAY}`;
  context.fillText('RECAP', 540, 254);

  context.drawImage(await carImage(who.car), 290, 270, 500, 263);

  // Your result: the name, the headline in your own words, the score in the outcome's colour.
  context.fillStyle = '#f5f9ff';
  context.font = `italic 900 58px ${DISPLAY}`;
  context.fillText(fit(context, who.name.toUpperCase(), 940), 540, 600);
  context.fillStyle = '#a7b5d9';
  context.font = `600 34px ${BODY}`;
  const headline = recap.result.headline
    .replace(/\byou\b/, who.name)
    .replace(/^You\b/, who.name)
    .replace(/^Your side\b/, `${who.name}'s side`);
  context.fillText(fit(context, headline, 940), 540, 652);
  if (recap.result.score) {
    context.fillStyle = OUTCOME_COLOUR[recap.result.outcome];
    context.font = `italic 900 92px ${DISPLAY}`;
    context.fillText(fit(context, recap.result.score, 940), 540, 748);
  }

  // Three rows: the MVP, your biggest leak, and who's next.
  const rows: { label: string; value: string; note: string; car: Partial<CarParts> | null | undefined }[] = [
    ...(recap.mvp ? [{ label: 'MVP', value: recap.mvp.names, note: recap.mvp.points !== null ? `${signed(recap.mvp.points)} points` : '', car: who.mvpCar }] : []),
    ...(recap.leak
      ? [{ label: 'Biggest leak', value: recap.leak.kind === null ? 'A clean week' : `−${recap.leak.points} points`, note: recap.leak.kind === null ? 'Nothing given away' : recap.leak.text.replace(/ cost you .*/, ''), car: undefined }]
      : []),
    {
      label: 'Next up',
      value: recap.next.name ?? recap.next.text,
      note: recap.next.odds !== null ? `${Math.round(recap.next.odds * 100)}% to win` : recap.next.name ? `Week ${recap.next.week}` : '',
      car: recap.next.opponent ? who.nextCar : undefined,
    },
  ];
  let y = 800;
  for (const row of rows) {
    context.fillStyle = 'rgba(94, 224, 255, 0.07)';
    context.strokeStyle = 'rgba(94, 224, 255, 0.22)';
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(80, y, 920, 136, 22);
    context.fill();
    context.stroke();
    const text = row.car !== undefined ? 300 : 106;
    if (row.car !== undefined) context.drawImage(await carImage(row.car), 100, y + 20, 180, 95);
    context.textAlign = 'left';
    context.fillStyle = '#5ee0ff';
    context.font = `italic 800 26px ${DISPLAY}`;
    context.fillText(row.label.toUpperCase(), text, y + 42);
    context.fillStyle = '#f5f9ff';
    context.font = `italic 900 46px ${DISPLAY}`;
    context.fillText(fit(context, row.value, 960 - text), text, y + 92);
    if (row.note) {
      context.fillStyle = '#a7b5d9';
      context.font = `600 24px ${BODY}`;
      context.textAlign = 'right';
      context.fillText(fit(context, row.note, 400), 976, y + 42);
    }
    y += 152;
  }

  context.textAlign = 'center';
  context.fillStyle = 'rgba(167, 181, 217, 0.8)';
  context.font = `italic 800 28px ${DISPLAY}`;
  context.fillText('TIER C LEAGUE', 540, REEL_HEIGHT - 52);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The card could not be made.'))), 'image/png'));
}
