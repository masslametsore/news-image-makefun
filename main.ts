// The World in One Page — a program that draws one newspaper-style poster summing up
// the world's news of Friday 27 November 2026 and writes it to /output/entry.png.
// Node 22, standard library only, no network. The picture is drawn pixel by pixel
// with a built-in 5x7 font and simple vector icons, then encoded as a PNG with
// node:zlib. Two runs write the same bytes: everything is a pure function of the
// constants in this file.

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: [number, number, number] = [247, 243, 233];
const INK: [number, number, number] = [20, 22, 26];
const RED: [number, number, number] = [179, 32, 44];
const BLUE: [number, number, number] = [29, 78, 137];
const TEAL: [number, number, number] = [14, 116, 110];
const GOLD: [number, number, number] = [176, 124, 22];
const GREEN: [number, number, number] = [38, 120, 56];
const GREY: [number, number, number] = [96, 96, 96];
const CARD: [number, number, number] = [255, 253, 247];
const SEA: [number, number, number] = [173, 205, 224];

const px = new Uint8Array(W * H * 3);

function set(x: number, y: number, c: [number, number, number]): void {
  const xi = Math.round(x), yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  const xi = Math.round(x), yi = Math.round(y), wi = Math.round(w), hi = Math.round(h);
  for (let j = yi; j < yi + hi; j++) for (let i = xi; i < xi + wi; i++) set(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, t: number, c: [number, number, number]): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c); rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: [number, number, number]): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  const r = Math.floor(t / 2);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    rect(x - r, y - r, t, t, c);
  }
}
function disc(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++)
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) set(i, j, c);
}
function ring(cx: number, cy: number, r: number, t: number, c: [number, number, number]): void {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++) {
      const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
      if (d <= r && d > r - t) set(i, j, c);
    }
}

// ---------------------------------------------------------------- 5x7 font
const GLYPHS: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '#####'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '.##..', '.#...'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '.#.##', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '..#..', '..#..', '..#..', '.#...', '.#...'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '€': ['.###.', '#....', '#####', '#....', '#####', '#....', '.###.'],
  '°': ['.##..', '#..#.', '.##..', '.....', '.....', '.....', '.....'],
  '·': ['.....', '.....', '.....', '.##..', '.##..', '.....', '.....'],
  '▲': ['..#..', '.###.', '#####', '..#..', '..#..', '..#..', '..#..'],
  '_': ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
};

function textWidth(s: string, scale: number): number {
  return s.length === 0 ? 0 : s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: [number, number, number]): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = GLYPHS[ch] ?? GLYPHS['?'];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === '#') rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function drawCentered(s: string, y: number, scale: number, c: [number, number, number]): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, scale) <= maxW) cur = trial;
    else { if (cur !== '') lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawWrapped(s: string, x: number, y: number, scale: number, lh: number, maxW: number, c: [number, number, number]): number {
  const lines = wrap(s, scale, maxW);
  lines.forEach((ln, i) => drawText(ln, x, y + i * lh, scale, c));
  return lines.length;
}

// ---------------------------------------------------------------- icons
function iconShip(x: number, y: number, s: number): void {
  // hull, bridge, containers, sea — drawn in a box of size s (square-ish, s wide, s*0.8 tall)
  rect(x, y + s * 0.52, s * 0.92, s * 0.10, INK); // hull
  line(x + s * 0.04, y + s * 0.62, x + s * 0.14, y + s * 0.72, 5, INK);
  line(x + s * 0.88, y + s * 0.62, x + s * 0.78, y + s * 0.72, 5, INK);
  rect(x + s * 0.14, y + s * 0.72, s * 0.64, s * 0.05, INK);
  rect(x + s * 0.62, y + s * 0.30, s * 0.16, s * 0.22, INK); // bridge
  rect(x + s * 0.66, y + s * 0.22, s * 0.08, s * 0.08, INK);
  rect(x + s * 0.10, y + s * 0.38, s * 0.20, s * 0.14, RED); // containers
  rect(x + s * 0.32, y + s * 0.38, s * 0.20, s * 0.14, BLUE);
  rect(x + s * 0.10, y + s * 0.24, s * 0.20, s * 0.14, GOLD);
  for (let i = 0; i < 5; i++) { // waves
    const wx = x + i * s * 0.19;
    line(wx, y + s * 0.86, wx + s * 0.08, y + s * 0.80, 4, BLUE);
    line(wx + s * 0.08, y + s * 0.80, wx + s * 0.16, y + s * 0.86, 4, BLUE);
  }
}
function iconBallot(x: number, y: number, s: number): void {
  rect(x + s * 0.12, y + s * 0.42, s * 0.76, s * 0.48, INK);
  rect(x + s * 0.30, y + s * 0.52, s * 0.40, s * 0.07, PAPER);
  rect(x + s * 0.34, y + s * 0.06, s * 0.32, s * 0.36, CARD);
  frame(x + s * 0.34, y + s * 0.06, s * 0.32, s * 0.36, 4, INK);
  line(x + s * 0.40, y + s * 0.24, x + s * 0.47, y + s * 0.31, 5, RED);
  line(x + s * 0.47, y + s * 0.31, x + s * 0.60, y + s * 0.15, 5, RED);
}
function iconChart(x: number, y: number, s: number): void {
  line(x + s * 0.10, y + s * 0.86, x + s * 0.10, y + s * 0.12, 5, INK);
  line(x + s * 0.10, y + s * 0.86, x + s * 0.90, y + s * 0.86, 5, INK);
  line(x + s * 0.16, y + s * 0.70, x + s * 0.38, y + s * 0.52, 7, GREEN);
  line(x + s * 0.38, y + s * 0.52, x + s * 0.55, y + s * 0.60, 7, GREEN);
  line(x + s * 0.55, y + s * 0.60, x + s * 0.82, y + s * 0.24, 7, GREEN);
  line(x + s * 0.82, y + s * 0.24, x + s * 0.66, y + s * 0.22, 7, GREEN);
  line(x + s * 0.82, y + s * 0.24, x + s * 0.84, y + s * 0.40, 7, GREEN);
}
function iconStorm(x: number, y: number, s: number): void {
  disc(x + s * 0.36, y + s * 0.34, Math.round(s * 0.20), GREY);
  disc(x + s * 0.58, y + s * 0.30, Math.round(s * 0.24), GREY);
  disc(x + s * 0.72, y + s * 0.38, Math.round(s * 0.17), GREY);
  rect(x + s * 0.18, y + s * 0.34, s * 0.66, s * 0.14, GREY);
  const bolt: [number, number][] = [[0.52, 0.46], [0.38, 0.72], [0.50, 0.72], [0.40, 0.96], [0.64, 0.64], [0.52, 0.64]];
  for (let i = 0; i + 1 < bolt.length; i += 2) {
    // draw as two thick segments approximating a lightning polygon
  }
  line(x + s * 0.54, y + s * 0.46, x + s * 0.40, y + s * 0.70, 7, GOLD);
  line(x + s * 0.40, y + s * 0.70, x + s * 0.52, y + s * 0.70, 7, GOLD);
  line(x + s * 0.52, y + s * 0.70, x + s * 0.42, y + s * 0.94, 7, GOLD);
}
function iconScales(x: number, y: number, s: number): void {
  rect(x + s * 0.46, y + s * 0.10, s * 0.08, s * 0.66, INK);
  rect(x + s * 0.26, y + s * 0.82, s * 0.48, s * 0.08, INK);
  rect(x + s * 0.10, y + s * 0.16, s * 0.80, s * 0.06, INK);
  line(x + s * 0.16, y + s * 0.22, x + s * 0.06, y + s * 0.46, 4, INK);
  line(x + s * 0.16, y + s * 0.22, x + s * 0.26, y + s * 0.46, 4, INK);
  line(x + s * 0.05, y + s * 0.46, x + s * 0.27, y + s * 0.46, 6, GOLD);
  line(x + s * 0.84, y + s * 0.22, x + s * 0.74, y + s * 0.46, 4, INK);
  line(x + s * 0.84, y + s * 0.22, x + s * 0.94, y + s * 0.46, 4, INK);
  line(x + s * 0.73, y + s * 0.46, x + s * 0.95, y + s * 0.46, 6, GOLD);
  disc(x + s * 0.5, y + s * 0.10, Math.round(s * 0.05), RED);
}
function iconBurst(x: number, y: number, s: number): void {
  const cx = x + s * 0.5, cy = y + s * 0.52;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    line(cx, cy, cx + Math.cos(a) * s * 0.42, cy + Math.sin(a) * s * 0.42, 6, RED);
  }
  disc(cx, cy, Math.round(s * 0.14), GOLD);
  disc(cx, cy, Math.round(s * 0.07), RED);
}
function iconFlame(x: number, y: number, s: number): void {
  const cx = x + s * 0.5;
  for (let j = 0; j < s * 0.8; j++) {
    const t = j / (s * 0.8);
    const wdt = Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * s * 0.30 * (1 - t * 0.35);
    const yy = y + s * 0.88 - j;
    rect(Math.round(cx - wdt + Math.sin(t * 9) * s * 0.03), Math.round(yy), Math.round(wdt * 2), 2, t < 0.45 ? GOLD : RED);
  }
  rect(x + s * 0.16, y + s * 0.90, s * 0.68, s * 0.06, INK);
}
function iconDown(x: number, y: number, s: number): void {
  line(x + s * 0.12, y + s * 0.16, x + s * 0.36, y + s * 0.40, 7, BLUE);
  line(x + s * 0.36, y + s * 0.40, x + s * 0.52, y + s * 0.30, 7, BLUE);
  line(x + s * 0.52, y + s * 0.30, x + s * 0.80, y + s * 0.66, 7, BLUE);
  line(x + s * 0.80, y + s * 0.66, x + s * 0.62, y + s * 0.68, 7, BLUE);
  line(x + s * 0.80, y + s * 0.66, x + s * 0.78, y + s * 0.48, 7, BLUE);
}
function iconShield(x: number, y: number, s: number): void {
  for (let j = 0; j < s * 0.84; j++) {
    const t = j / (s * 0.84);
    const half = t < 0.55 ? s * 0.36 : s * 0.36 * (1 - (t - 0.55) / 0.45) + s * 0.02;
    rect(Math.round(x + s * 0.5 - half), Math.round(y + s * 0.06 + j), Math.round(half * 2), 2, TEAL);
  }
  drawText('€', x + s * 0.36, y + s * 0.24, 4, PAPER);
}
function iconSyringe(x: number, y: number, s: number): void {
  line(x + s * 0.30, y + s * 0.70, x + s * 0.62, y + s * 0.38, 12, BLUE);
  line(x + s * 0.62, y + s * 0.38, x + s * 0.86, y + s * 0.14, 5, INK);
  line(x + s * 0.22, y + s * 0.62, x + s * 0.38, y + s * 0.78, 6, INK);
  line(x + s * 0.58, y + s * 0.30, x + s * 0.70, y + s * 0.42, 6, INK);
  disc(x + s * 0.46, y + s * 0.54, Math.round(s * 0.07), TEAL);
}
function iconMedal(x: number, y: number, s: number): void {
  line(x + s * 0.34, y + s * 0.06, x + s * 0.46, y + s * 0.36, 8, RED);
  line(x + s * 0.66, y + s * 0.06, x + s * 0.54, y + s * 0.36, 8, BLUE);
  ring(x + s * 0.5, y + s * 0.62, Math.round(s * 0.26), 6, GOLD);
  disc(x + s * 0.5, y + s * 0.62, Math.round(s * 0.10), GOLD);
}
function iconThermo(x: number, y: number, s: number): void {
  rect(x + s * 0.44, y + s * 0.06, s * 0.12, s * 0.56, INK);
  rect(x + s * 0.47, y + s * 0.30, s * 0.06, s * 0.32, RED);
  disc(x + s * 0.5, y + s * 0.74, Math.round(s * 0.17), RED);
  for (let i = 0; i < 3; i++) rect(x + s * 0.60, y + s * (0.14 + i * 0.14), s * 0.12, 4, INK);
}

// ---------------------------------------------------------------- compose
rect(0, 0, W, H, PAPER);
frame(10, 10, W - 20, H - 20, 3, INK);

// masthead
drawCentered('THE WORLD IN ONE PAGE', 30, 8, INK);
rect(24, 122, W - 48, 7, RED);
rect(24, 136, W - 48, 2, INK);
drawCentered('FRIDAY 27 NOVEMBER 2026 · ONE DAY OF WORLD NEWS', 148, 3, INK);

// lead story
const LY = 190, LH = 256;
rect(24, LY, W - 48, LH, CARD);
frame(24, LY, W - 48, LH, 3, INK);
rect(24, LY, W - 48, 10, RED);
rect(40, LY + 24, 300, 200, SEA);
iconShip(56, LY + 30, 215);
drawText('TOP STORY · GULF OF OMAN', 372, LY + 28, 3, RED);
drawText('US DISABLES SHIP', 372, LY + 64, 6, INK);
drawText('RUNNING THE IRAN', 372, LY + 110, 6, INK);
drawText('BLOCKADE', 372, LY + 156, 6, INK);
drawWrapped(
  'AIRCRAFT STRUCK THE STERN OF THE M/V PACIFIC ARCHER AFTER IT SAILED FROM BANDAR ABBAS. CREW UNHARMED. TEHRAN VOWS HORMUZ STAYS SHUT.',
  372, LY + 204, 2, 17, 604, GREY);

// story cards: 2 columns x 4 rows
function storyCard(x: number, y: number, accent: [number, number, number],
  icon: (a: number, b: number, c: number) => void, kicker: string, headline: string, body: string): void {
  const w = 482, h = 104;
  rect(x, y, w, h, CARD);
  frame(x, y, w, h, 2, INK);
  rect(x, y, w, 6, accent);
  icon(x + 16, y + 22, 64);
  drawText(kicker, x + 96, y + 12, 2, accent);
  const hl = wrap(headline, 3, w - 112);
  hl.forEach((ln, i) => drawText(ln, x + 96, y + 32 + i * 23, 3, INK));
  drawWrapped(body, x + 96, y + 32 + hl.length * 23 + 3, 2, 16, w - 112, GREY);
}
const R1 = 462, R2 = 574, R3 = 686, R4 = 798, CL = 24, CR = 518;
storyCard(CL, R1, BLUE, iconBallot, 'POLITICS · SPAIN',
  'SPAIN VOTES SUNDAY IN SNAP ELECTION',
  'SANCHEZ TRAILS CONSERVATIVES');
storyCard(CR, R1, GREEN, iconChart, 'ECONOMY · WORLD',
  'WORLD STOCKS RALLY, AI FEARS EASE',
  'S&P 500 +1.6%, SHANGHAI +3.74%');
storyCard(CL, R2, GREY, iconStorm, 'DISASTER · USA',
  'STORMS CUT POWER AFTER THANKSGIVING',
  'HUNDREDS OF THOUSANDS DARK');
storyCard(CR, R2, GOLD, iconScales, 'JUSTICE · KENYA',
  'CULT LEADER CONVICTED IN KENYA',
  'MACKENZIE: 123 MORE DEATHS');
storyCard(CL, R3, RED, iconBurst, 'CONFLICT · GAZA',
  'STRIKES KILL NINE IN GAZA',
  'INCL. A HAMAS DEPUTY MINISTER');
storyCard(CR, R3, RED, iconFlame, 'DISASTER · EGYPT',
  'CAIRO TANKER FIRE KILLS 31',
  'TANKER OVERTURNS; DRIVER HELD');
storyCard(CL, R4, BLUE, iconDown, 'MIGRATION · UK',
  'UK NET MIGRATION AT 1997 LOW',
  'DOWN 90%+ FROM RECORD PEAK');
storyCard(CR, R4, TEAL, iconShield, 'POLITICS · GERMANY',
  'GERMANY LIFTS DEFENSE SPENDING',
  '2027 BUDGET ADDS UKRAINE AID');

// bottom strip: three mini stories
const BY = 918;
rect(24, BY, W - 48, 54, INK);
drawText('UGANDA TESTS EBOLA VACCINE', 40, BY + 9, 2, PAPER);
drawText('AS CONGO OUTBREAK GROWS', 40, BY + 31, 2, [190, 190, 190]);
drawText('MALININ SETS SKATING RECORD', 372, BY + 9, 2, PAPER);
drawText('WORLD MARK IN TOKYO', 372, BY + 31, 2, [190, 190, 190]);
drawText('EARTH OVER 2°C, 7 DAYS', 700, BY + 9, 2, PAPER);
drawText('WARMING STREAK WORLDWIDE', 700, BY + 31, 2, [190, 190, 190]);

drawCentered('12 STORIES · 6 CONTINENTS · SOURCES: REUTERS, AP, BBC, AL JAZEERA', 982, 2, GREY);

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0; // filter: none
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote ${png.length} bytes to ${join(outDir, 'entry.png')}`);
