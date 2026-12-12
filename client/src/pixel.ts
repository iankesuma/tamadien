import type { Character, Tema } from '../../shared/src/characters';
import type { Phase } from '../../shared/src/types';

// ---------- colour helpers ----------
function hex2rgb(h: string) {
  const s = h.replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function shade(hex: string, amt: number) {
  const [r, g, b] = hex2rgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
export function alpha(hex: string, a: number) {
  const [r, g, b] = hex2rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export const THEME_COLORS: Record<Tema, string> = {
  'Penjaga Hutan': '#4f9a5a', Pelangi: '#d95f76', Salju: '#9dc6e0', Penjelajah: '#b07a3a',
  Samudra: '#3f7fbf', 'Api Baik': '#e2703a', Bulan: '#c9b04a', Bintang: '#7a6fd0',
  Awan: '#9aa7b5', Bunga: '#e08ab0',
};

const INK = '#1b2a24';
const EYE = '#18241f';

// ---------- character sprite ----------
type G = CanvasRenderingContext2D;
const rect = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function headAnchor(arch: string): { hx: number; hy: number; hw: number; hh: number } {
  switch (arch) {
    case 'b': return { hx: 15, hy: 4, hw: 7, hh: 7 };
    case 'f': return { hx: 14, hy: 9, hw: 8, hh: 6 };
    case 's': return { hx: 15, hy: 6, hw: 7, hh: 6 };
    case 'i': return { hx: 12, hy: 7, hw: 6, hh: 5 };
    case 't': return { hx: 17, hy: 10, hw: 6, hh: 5 };
    case 'r': return { hx: 14, hy: 6, hw: 8, hh: 6 };
    case 'w': return { hx: 16, hy: 8, hw: 6, hh: 6 };
    case 'n': return { hx: 16, hy: 9, hw: 6, hh: 5 };
    case 'c': return { hx: 16, hy: 9, hw: 6, hh: 5 };
    case 'j': return { hx: 14, hy: 7, hw: 5, hh: 4 };
    case 'o': return { hx: 14, hy: 6, hw: 7, hh: 6 };
    case 'a': return { hx: 15, hy: 4, hw: 7, hh: 7 };
    default: return { hx: 16, hy: 5, hw: 7, hh: 7 };
  }
}

function drawPattern(g: G, ch: Character, x: number, y: number, w: number, h: number, body: string) {
  const dk = shade(ch.color, -38);
  if (ch.pattern === 'stripe') {
    for (let i = x + 2; i < x + w - 1; i += 3) rect(g, i, y, 1, h, dk);
  } else if (ch.pattern === 'spot') {
    let seed = ch.id.charCodeAt(0) * 31 + ch.id.charCodeAt(1) * 7 + ch.nama.length * 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 6; i++) {
      const px = x + 1 + Math.floor(rnd() * (w - 2));
      const py = y + 1 + Math.floor(rnd() * (h - 2));
      rect(g, px, py, rnd() > 0.6 ? 2 : 1, 1, dk);
    }
  } else if (ch.pattern === 'scale') {
    for (let yy = y + 1; yy < y + h; yy += 2) {
      for (let xx = x + 1; xx < x + w; xx += 2) rect(g, xx, yy, 1, 1, shade(ch.color, -22));
    }
  }
}

function ears(g: G, ch: Character, hx: number, hy: number, hw: number, body: string) {
  const dk = shade(ch.color, -18);
  if (ch.ears === 'none') return;
  if (ch.ears === 'round') {
    rect(g, hx + 1, hy - 2, 3, 3, dk);
    rect(g, hx + hw - 3, hy - 2, 3, 3, dk);
    rect(g, hx + 2, hy - 1, 1, 2, lightPink(ch.color));
    rect(g, hx + hw - 2, hy - 1, 1, 2, lightPink(ch.color));
  } else if (ch.ears === 'pointy') {
    rect(g, hx + 1, hy - 2, 2, 3, dk);
    rect(g, hx + hw - 3, hy - 2, 2, 3, dk);
    rect(g, hx + 1, hy - 3, 1, 1, dk);
    rect(g, hx + hw - 2, hy - 3, 1, 1, dk);
  } else {
    rect(g, hx + 1, hy - 5, 2, 6, dk);
    rect(g, hx + hw - 3, hy - 5, 2, 6, dk);
    rect(g, hx + 1, hy - 4, 1, 4, lightPink(ch.color));
    rect(g, hx + hw - 2, hy - 4, 1, 4, lightPink(ch.color));
  }
}
const lightPink = (c: string) => shade(c, 46);

function bodyQuad(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), belly = shade(ch.color, 40);
  const adult = phase === 'Dewasa';
  const baby = phase === 'Bayi';
  const top = baby ? 11 : 9;
  const bh = baby ? 6 : adult ? 8 : 7;
  // legs
  for (const lx of [6, 10, adult ? 15 : 14, adult ? 18 : 17]) rect(g, lx, top + bh, 2, baby ? 4 : 5, dk);
  // tail
  if (ch.arch === 'q') {
    rect(g, 2, top + 1, 3, 2, dk);
    rect(g, 1, top - 1, 2, 3, dk);
  }
  // body
  rect(g, 5, top, adult ? 15 : 13, bh, body);
  rect(g, 7, top + bh - 3, 9, 2, belly);
  drawPattern(g, ch, 5, top, adult ? 15 : 13, bh, body);
  // neck + head
  const { hx, hy, hw, hh } = headAnchor('q');
  rect(g, hx - 1, hy + hh - 1, hw, 2, body);
  rect(g, hx, hy, hw, hh, body);
  rect(g, hx + hw - 1, hy + 2, 2, 3, belly);
  ears(g, ch, hx, hy, hw, body);
  // horn for some animals
  if (/Banteng|Kambing|Anoa|Kerbau|Badak|Rusa|Kijang|Unta/.test(ch.hewan)) {
    rect(g, hx + 1, hy - 3, 1, 3, '#e8dcc8');
    rect(g, hx + hw - 2, hy - 3, 1, 3, '#e8dcc8');
  }
  // face
  rect(g, hx + hw - 3, hy + 2, 1, 2, EYE);
  rect(g, hx + hw - 1, hy + 4, 1, 1, INK);
  if (adult) rect(g, hx + 1, hy - 1, hw - 2, 1, shade(ch.color, -45));
  if (ch.pattern === 'mask') rect(g, hx + hw - 4, hy + 1, 4, 3, shade(ch.color, -55));
  return { hx, hy, hw, hh };
}

function bodyApe(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), belly = shade(ch.color, 38);
  const baby = phase === 'Bayi';
  const top = baby ? 10 : 8;
  rect(g, 8, top + 8, 2, 4, dk); rect(g, 12, top + 8, 2, 4, dk);
  rect(g, 7, top, 9, 9, body);
  rect(g, 9, top + 3, 5, 5, belly);
  rect(g, 6, top + 1, 2, 6, dk); rect(g, 15, top + 1, 2, 6, dk);
  const { hx, hy, hw, hh } = headAnchor('a');
  rect(g, hx, hy, hw, hh, body);
  rect(g, hx + 1, hy + 3, hw - 2, 3, shade(ch.color, 26));
  ears(g, ch, hx, hy, hw, body);
  rect(g, hx + hw - 3, hy + 2, 1, 2, EYE);
  rect(g, hx + 2, hy - 1, hw - 2, 1, dk);
  return { hx, hy, hw, hh };
}

function bodyBird(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -28), belly = shade(ch.color, 40);
  const b = ch.hewan;
  rect(g, 9, 19, 1, 3, '#e0a030'); rect(g, 13, 19, 1, 3, '#e0a030');
  rect(g, 7, 10, 10, 8, body);
  rect(g, 9, 14, 6, 4, belly);
  rect(g, 6, 11, 2, 5, dk);
  if (/Merak|Cendrawasih|Kalkun|Ayam/.test(b)) { rect(g, 3, 10, 4, 7, dk); rect(g, 2, 8, 2, 8, shade(ch.color, -50)); }
  else { rect(g, 3, 11, 4, 3, dk); }
  rect(g, 10, 10, 5, 3, shade(ch.color, -16));
  const { hx, hy, hw, hh } = headAnchor('b');
  rect(g, hx, hy, hw, hh, body);
  rect(g, hx + hw, hy + 2, 2, 2, '#f2a93b');
  rect(g, hx + hw - 2, hy + 2, 1, 2, EYE);
  if (/Angsa|Bebek|Flamingo|Pelikan|Bangau|Burung Unta/.test(b)) rect(g, hx - 1, hy + hh, 2, 4, body);
  if (/Ayam|Kalkun/.test(b)) rect(g, hx + 1, hy - 2, 2, 2, '#d94a4a');
  return { hx, hy, hw, hh };
}

function bodyFish(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), belly = shade(ch.color, 40);
  rect(g, 5, 10, 13, 6, body);
  rect(g, 7, 13, 9, 3, belly);
  rect(g, 2, 8, 4, 10, dk);       // tail
  rect(g, 4, 10, 2, 6, body);
  rect(g, 9, 8, 4, 2, dk);        // dorsal
  rect(g, 9, 16, 3, 2, dk);
  const { hx, hy, hw, hh } = headAnchor('f');
  rect(g, hx + 2, hy + 2, 1, 2, EYE);
  rect(g, hx + hw, hy + 2, 1, 2, '#e07a90');
  drawPattern(g, ch, 6, 10, 12, 6, body);
  if (/Kuda Laut/.test(ch.hewan)) { rect(g, 16, 12, 3, 1, body); rect(g, 18, 8, 2, 4, body); }
  return { hx, hy, hw, hh };
}

function bodySerpent(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -34), mid = shade(ch.color, 12);
  const belly = shade(ch.color, 52), spot = shade(ch.color, -46);
  const s = phase === 'Bayi' ? 1 : 0;
  // --- gulungan badan ---
  rect(g, 6, 19, 12, 1, body);
  rect(g, 4, 20, 16, 2, body);
  rect(g, 6, 22, 12, 1, dk);
  rect(g, 5, 21, 14, 1, mid);
  rect(g, 19, 20, 2, 1, body);
  rect(g, 21, 19, 1, 1, dk);
  // --- leher ---
  rect(g, 10, 12 + s, 4, 8, body);
  rect(g, 11, 13 + s, 2, 6, belly);
  rect(g, 10, 12 + s, 1, 8, dk);
  // --- tudung (melebar di bahu, menyempit ke bawah) ---
  rect(g, 8, 7 + s, 8, 1, body);
  rect(g, 7, 8 + s, 10, 1, body);
  rect(g, 6, 9 + s, 12, 3, body);
  rect(g, 7, 12 + s, 10, 1, body);
  rect(g, 8, 13 + s, 8, 1, body);
  rect(g, 6, 9 + s, 1, 3, mid);
  rect(g, 17, 9 + s, 1, 3, dk);
  // --- kepala dengan garis luar gelap supaya terpisah dari tudung ---
  const hx = 8, hy = 1 + s, hw = 8, hh = 6;
  rect(g, hx, hy, hw, hh, dk);
  rect(g, hx + 1, hy + 1, hw - 2, hh - 2, body);
  rect(g, hx + 1, hy + 1, hw - 2, 1, mid);
  // mata + mulut
  const ex = hx + 2, ey = hy + 2;
  rect(g, ex, ey, 1, 2, EYE);
  rect(g, ex + 3, ey, 1, 2, EYE);
  rect(g, ex, ey, 1, 1, '#d7ecdd');
  rect(g, ex + 3, ey, 1, 1, '#d7ecdd');
  rect(g, ex + 1, ey + 2, 2, 1, dk);
  // --- pola halus ---
  if (ch.pattern === 'scale') {
    rect(g, 8, 10 + s, 1, 1, spot);
    rect(g, 11, 9 + s, 1, 1, spot);
    rect(g, 14, 10 + s, 1, 1, spot);
    rect(g, 11, 11 + s, 1, 1, spot);
  } else if (ch.pattern === 'stripe') {
    rect(g, 10, 9 + s, 1, 3, spot);
    rect(g, 13, 9 + s, 1, 3, spot);
  } else if (ch.pattern === 'spot') {
    rect(g, 8, 10 + s, 1, 1, spot);
    rect(g, 14, 10 + s, 1, 1, spot);
  }
  return { hx: hx + 1, hy: hy + 1, hw: hw - 2, hh: hh - 2 };
}

function bodyInsect(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30);
  if (/Kupu|Capung|Belalang/.test(ch.hewan)) {
    rect(g, 9, 10, 4, 8, body);
    rect(g, 5, 8, 4, 6, alpha(ch.color, 0.85));
    rect(g, 13, 8, 4, 6, alpha(ch.color, 0.85));
    rect(g, 11, 6, 2, 4, body);
    rect(g, 10, 5, 1, 1, EYE); rect(g, 13, 5, 1, 1, EYE);
    return { hx: 10, hy: 5, hw: 4, hh: 4 };
  }
  rect(g, 8, 10, 8, 8, body);
  rect(g, 9, 9, 6, 2, shade(ch.color, 30));
  rect(g, 7, 11, 1, 4, dk); rect(g, 16, 11, 1, 4, dk);
  drawPattern(g, ch, 8, 10, 8, 8, body);
  rect(g, 8, 18, 2, 2, dk); rect(g, 14, 18, 2, 2, dk);
  return { hx: 10, hy: 7, hw: 5, hh: 4 };
}

function bodyTurtle(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), shell = shade(ch.color, -12);
  rect(g, 4, 11, 13, 7, shell);
  rect(g, 5, 12, 11, 2, shade(ch.color, 22));
  rect(g, 6, 16, 9, 2, shade(ch.color, -45));
  rect(g, 4, 18, 3, 2, body); rect(g, 13, 18, 3, 2, body);
  rect(g, 17, 10, 4, 4, body);
  rect(g, 20, 11, 1, 1, EYE);
  rect(g, 1, 13, 3, 2, body);
  return { hx: 17, hy: 10, hw: 4, hh: 4 };
}

function bodyFrog(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), belly = shade(ch.color, 42);
  rect(g, 5, 13, 14, 7, body);
  rect(g, 8, 16, 8, 4, belly);
  rect(g, 6, 19, 3, 2, dk); rect(g, 15, 19, 3, 2, dk);
  rect(g, 7, 9, 4, 4, body); rect(g, 13, 9, 4, 4, body);
  rect(g, 8, 10, 2, 2, '#f4f4e8'); rect(g, 14, 10, 2, 2, '#f4f4e8');
  rect(g, 9, 11, 1, 1, EYE); rect(g, 15, 11, 1, 1, EYE);
  return { hx: 13, hy: 9, hw: 4, hh: 4 };
}

function bodyWhale(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30), belly = shade(ch.color, 42);
  rect(g, 3, 11, 16, 8, body);
  rect(g, 5, 15, 12, 3, belly);
  rect(g, 1, 9, 4, 5, dk);
  rect(g, 2, 14, 3, 3, dk);
  rect(g, 8, 9, 5, 2, dk);
  rect(g, 18, 12, 2, 2, EYE);
  if (/Paus/.test(ch.hewan)) { rect(g, 12, 7, 1, 3, shade(ch.color, 50)); rect(g, 11, 6, 1, 1, '#cfeaff'); rect(g, 13, 6, 1, 1, '#cfeaff'); }
  return { hx: 17, hy: 11, hw: 4, hh: 5 };
}

function bodySnail(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30);
  rect(g, 4, 17, 15, 3, body);
  rect(g, 16, 13, 4, 5, body);
  rect(g, 6, 8, 10, 10, shade(ch.color, -10));
  rect(g, 8, 10, 6, 6, dk);
  rect(g, 9, 11, 4, 4, shade(ch.color, 20));
  rect(g, 18, 11, 1, 3, dk); rect(g, 20, 11, 1, 3, dk);
  rect(g, 18, 11, 1, 1, EYE); rect(g, 20, 11, 1, 1, EYE);
  return { hx: 16, hy: 12, hw: 5, hh: 5 };
}

function bodyCrab(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30);
  rect(g, 5, 12, 14, 6, body);
  rect(g, 3, 9, 3, 4, dk); rect(g, 18, 9, 3, 4, dk);
  for (const lx of [5, 8, 11, 14, 17]) rect(g, lx, 18, 1, 3, dk);
  rect(g, 8, 11, 2, 2, EYE); rect(g, 14, 11, 2, 2, EYE);
  return { hx: 10, hy: 10, hw: 6, hh: 4 };
}

function bodyJelly(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -25);
  rect(g, 6, 8, 12, 7, body);
  rect(g, 7, 7, 10, 2, shade(ch.color, 20));
  for (const lx of [7, 10, 13, 16]) rect(g, lx, 15, 1, 6, dk);
  rect(g, 9, 10, 1, 1, EYE); rect(g, 14, 10, 1, 1, EYE);
  return { hx: 8, hy: 7, hw: 10, hh: 4 };
}

function bodyOcto(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -30);
  rect(g, 7, 7, 10, 8, body);
  for (const lx of [6, 9, 12, 15]) rect(g, lx, 15, 2, 5, dk);
  rect(g, 9, 10, 2, 2, '#f4f4e8'); rect(g, 14, 10, 2, 2, '#f4f4e8');
  rect(g, 10, 11, 1, 1, EYE); rect(g, 15, 11, 1, 1, EYE);
  return { hx: 7, hy: 6, hw: 10, hh: 6 };
}

function drawEgg(g: G, ch: Character) {
  const base = shade(ch.color, 30);
  const dk = shade(ch.color, -10);
  rect(g, 8, 4, 9, 2, base);
  rect(g, 6, 6, 13, 12, base);
  rect(g, 5, 9, 15, 8, base);
  rect(g, 7, 18, 11, 2, base);
  rect(g, 9, 8, 4, 3, shade(ch.color, 58));
  rect(g, 8, 13, 2, 2, dk); rect(g, 13, 11, 2, 2, dk); rect(g, 11, 16, 2, 2, dk);
  rect(g, 15, 14, 2, 2, dk);
}

function drawAccessories(g: G, ch: Character, equipped: Record<string, string>, a: { hx: number; hy: number; hw: number; hh: number }) {
  const { hx, hy, hw } = a;
  const key = equipped?.Kepala;
  if (key === 'peci') {
    rect(g, hx, hy - 2, hw, 2, '#1c1c22');
    rect(g, hx - 1, hy, hw + 2, 1, '#2b2b33');
    rect(g, hx + 2, hy - 3, 2, 1, '#e8e2c8');
  } else if (key === 'topi') {
    rect(g, hx - 1, hy - 1, hw + 2, 1, '#c99a4a');
    rect(g, hx + 1, hy - 4, hw - 2, 3, '#e0b060');
    rect(g, hx + 2, hy - 3, hw - 4, 1, '#a8762f');
  } else if (key === 'kerudung') {
    rect(g, hx - 1, hy - 1, hw + 2, 2, '#e08ab0');
    rect(g, hx - 2, hy + 1, 2, 5, '#e08ab0');
    rect(g, hx + hw - 1, hy + 1, 2, 5, '#e08ab0');
    rect(g, hx + 1, hy + 1, hw - 2, 1, '#f0b0cc');
  }
  const eyes = equipped?.Mata;
  if (eyes === 'kacamata') {
    rect(g, hx + hw - 4, hy + 2, 3, 2, '#bfe6ff');
    rect(g, hx + 1, hy + 2, 3, 2, '#bfe6ff');
    rect(g, hx + 4, hy + 2, 1, 1, '#6b7a72');
  }
  const neck = equipped?.Leher;
  if (neck === 'syal') {
    rect(g, hx - 1, hy + a.hh, hw + 1, 2, '#d94a5a');
    rect(g, hx + hw - 2, hy + a.hh + 1, 2, 4, '#bf3a4a');
  } else if (neck === 'kalung') {
    rect(g, hx, hy + a.hh, hw, 1, '#e8c860');
    rect(g, hx + 3, hy + a.hh + 1, 1, 1, '#f2a93b');
  }
  const bodyAcc = equipped?.Badan;
  if (bodyAcc === 'jubah') {
    rect(g, 4, 11, 14, 7, '#6a4ac0');
    rect(g, 4, 11, 14, 1, '#8a6ae0');
    rect(g, 10, 12, 2, 5, '#c9b04a');
  } else if (bodyAcc === 'rompi') {
    rect(g, 5, 11, 5, 6, '#3f7fbf');
    rect(g, 14, 11, 4, 6, '#3f7fbf');
  }
}

export interface SpriteOpts { phase?: Phase; equipped?: Record<string, string> }

export function drawCharacter(g: G, ch: Character, opts: SpriteOpts = {}) {
  const phase = opts.phase || 'Remaja';
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 24, 24);
  if (phase === 'Telur') return drawEgg(g, ch);
  const s = phase === 'Bayi' ? 0.86 : phase === 'Dewasa' ? 1.06 : 1;
  g.save();
  if (s !== 1) {
    g.translate(12, 21);
    g.scale(s, s);
    g.translate(-12, -21);
  }
  let a: { hx: number; hy: number; hw: number; hh: number };
  switch (ch.arch) {
    case 'a': a = bodyApe(g, ch, phase); break;
    case 'b': a = bodyBird(g, ch, phase); break;
    case 'f': a = bodyFish(g, ch, phase); break;
    case 's': a = bodySerpent(g, ch, phase); break;
    case 'i': a = bodyInsect(g, ch, phase); break;
    case 't': a = bodyTurtle(g, ch, phase); break;
    case 'r': a = bodyFrog(g, ch, phase); break;
    case 'w': a = bodyWhale(g, ch, phase); break;
    case 'n': a = bodySnail(g, ch, phase); break;
    case 'c': a = bodyCrab(g, ch, phase); break;
    case 'j': a = bodyJelly(g, ch, phase); break;
    case 'o': a = bodyOcto(g, ch, phase); break;
    default: a = bodyQuad(g, ch, phase);
  }
  if (opts.equipped) drawAccessories(g, ch, opts.equipped, a);
  // theme ornament: a tiny accent scarf-tie colour
  const tc = THEME_COLORS[ch.tema];
  rect(g, a.hx + 1, a.hy + a.hh - 1, 2, 1, tc);
  g.restore();
}

// ---------- sprite as vector ----------
// Karakter digambar dengan fillRect pada grid 24x24. Di sini gambar tersebut direkam
// lalu dikeluarkan sebagai SVG, sehingga tetap tajam (crisp) di semua ukuran & DPR
// tanpa di-raster pada 96 px seperti sebelumnya.
const S = 4; // 24 x 4 = 96 unit di dalam viewBox
const cache = new Map<string, string>();

function recordSprite(ch: Character, opts: SpriteOpts): string {
  const out: string[] = [];
  let sx = 1, sy = 1, tx = 0, ty = 0, fill = '#000';
  const stack: number[][] = [];
  const rec: any = {
    get fillStyle() { return fill; },
    set fillStyle(v: string) { fill = v; },
    imageSmoothingEnabled: false,
    fillRect(x: number, y: number, w: number, h: number) {
      const X = Math.round((tx + x * sx) * S);
      const Y = Math.round((ty + y * sy) * S);
      const W = Math.round(w * sx * S);
      const H = Math.round(h * sy * S);
      if (W <= 0 || H <= 0) return;
      out.push(`<rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="${fill}"/>`);
    },
    clearRect() { /* rekam kosong: latar transparan */ },
    save() { stack.push([sx, sy, tx, ty]); },
    restore() { const p = stack.pop(); if (p) { sx = p[0]; sy = p[1]; tx = p[2]; ty = p[3]; } },
    translate(x: number, y: number) { tx += x * sx; ty += y * sy; },
    scale(k: number) { sx *= k; sy *= k; },
  };
  drawCharacter(rec, ch, opts);
  return out.join('');
}

export function spriteURL(ch: Character, opts: SpriteOpts = {}, px = 96): string {
  const key = `${ch.id}|${opts.phase || 'Remaja'}|${JSON.stringify(opts.equipped || {})}|${px}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${24 * S} ${24 * S}" ` +
    `width="${px}" height="${px}" shape-rendering="crispEdges">${recordSprite(ch, opts)}</svg>`;
  const url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  cache.set(key, url);
  return url;
}

// ---------- 12x12 pixel icons (SVG rects, crisp edges) ----------
type R = [number, number, number, number, number]; // x,y,w,h,colour index
const ICONS: Record<string, R[]> = {
  home: [[4, 2, 4, 2, 0], [2, 4, 8, 2, 0], [3, 6, 6, 5, 0], [5, 8, 2, 3, 1]],
  tasks: [[3, 1, 6, 10, 0], [4, 2, 4, 8, 1], [4, 4, 4, 1, 0], [4, 6, 3, 1, 0], [4, 8, 2, 1, 0]],
  char: [[3, 1, 6, 5, 0], [2, 6, 8, 4, 0], [3, 10, 2, 1, 0], [7, 10, 2, 1, 0], [4, 2, 1, 2, 1], [7, 2, 1, 2, 1], [5, 5, 2, 1, 1]],
  play: [[2, 2, 2, 8, 0], [4, 3, 2, 6, 0], [6, 4, 2, 4, 0], [8, 5, 2, 2, 0]],
  learn: [[2, 2, 4, 9, 0], [6, 2, 4, 9, 0], [3, 3, 2, 7, 1], [7, 3, 2, 7, 1], [5, 4, 2, 6, 0]],
  garden: [[5, 4, 2, 7, 0], [3, 2, 3, 3, 1], [6, 1, 3, 3, 1], [2, 10, 8, 1, 0], [4, 7, 1, 2, 1]],
  shop: [[2, 3, 8, 2, 1], [2, 4, 8, 6, 0], [4, 6, 4, 3, 1], [4, 3, 1, 3, 1], [7, 3, 1, 3, 1]],
  lock: [[3, 3, 6, 6, 0], [4, 2, 4, 2, 0], [5, 5, 2, 2, 1]],
  sound: [[1, 4, 2, 4, 0], [3, 3, 2, 6, 0], [5, 2, 1, 3, 0], [5, 7, 1, 3, 0], [7, 4, 1, 1, 1], [8, 6, 1, 1, 1], [7, 8, 1, 1, 1]],
  bell: [[5, 2, 2, 1, 0], [4, 3, 4, 4, 0], [3, 7, 6, 2, 0], [5, 9, 2, 1, 0]],
  star: [[5, 1, 2, 2, 0], [4, 3, 4, 2, 0], [3, 4, 6, 2, 0], [4, 6, 2, 2, 0], [6, 6, 2, 2, 0], [4, 8, 1, 1, 0], [7, 8, 1, 1, 0]],
  coin: [[4, 2, 4, 1, 0], [3, 3, 6, 6, 0], [4, 9, 4, 1, 0], [5, 4, 2, 4, 1]],
  mosque: [[5, 1, 2, 2, 0], [4, 3, 4, 3, 0], [2, 6, 8, 3, 0], [1, 9, 10, 1, 0], [5, 7, 2, 2, 1]],
  food: [[3, 3, 6, 6, 0], [2, 4, 8, 2, 1], [4, 9, 4, 1, 0], [5, 5, 2, 2, 1]],
  bath: [[3, 4, 6, 5, 0], [2, 9, 8, 1, 0], [5, 2, 2, 2, 1]],
  ball: [[4, 2, 4, 8, 0], [2, 4, 8, 4, 0], [5, 3, 2, 2, 1]],
  sleep: [[4, 2, 4, 1, 0], [5, 3, 3, 1, 0], [4, 4, 4, 1, 0], [7, 6, 3, 1, 1], [8, 7, 2, 1, 1], [7, 8, 3, 1, 1]],
  egg: [[4, 1, 4, 2, 0], [3, 3, 6, 6, 0], [4, 9, 4, 1, 0], [5, 4, 2, 2, 1]],
  seed: [[5, 6, 2, 4, 0], [3, 4, 3, 3, 1], [6, 3, 3, 3, 1]],
  water: [[5, 1, 2, 3, 0], [4, 4, 4, 4, 0], [3, 8, 6, 2, 0]],
  harvest: [[4, 2, 4, 6, 0], [3, 8, 6, 1, 1], [5, 9, 2, 2, 0]],
  cart: [[2, 3, 1, 1, 0], [2, 4, 7, 4, 0], [3, 8, 2, 1, 1], [7, 8, 2, 1, 1]],
  badge: [[5, 1, 2, 2, 0], [4, 3, 4, 4, 0], [3, 4, 6, 2, 1], [4, 8, 2, 2, 0], [6, 8, 2, 2, 0]],
  check: [[2, 6, 2, 2, 0], [3, 8, 2, 2, 0], [5, 6, 2, 2, 0], [7, 4, 2, 2, 0], [8, 2, 2, 2, 0]],
  x: [[3, 3, 2, 2, 0], [7, 3, 2, 2, 0], [5, 5, 2, 2, 0], [3, 7, 2, 2, 0], [7, 7, 2, 2, 0]],
  up: [[5, 3, 2, 2, 0], [4, 5, 4, 2, 0], [3, 7, 6, 2, 0]],
  down: [[3, 3, 6, 2, 0], [4, 5, 4, 2, 0], [5, 7, 2, 2, 0]],
  search: [[3, 2, 4, 1, 0], [2, 3, 1, 4, 0], [7, 3, 1, 4, 0], [3, 7, 4, 1, 0], [6, 6, 1, 1, 0], [7, 7, 3, 1, 0]],
  plus: [[5, 2, 2, 8, 0], [2, 5, 8, 2, 0]],
  trash: [[3, 2, 6, 1, 0], [2, 3, 8, 1, 0], [4, 4, 4, 1, 0], [3, 5, 6, 5, 0], [5, 6, 1, 3, 1]],
  verify: [[2, 2, 8, 8, 0], [3, 3, 6, 6, 1], [4, 6, 2, 2, 0], [6, 4, 1, 2, 0], [7, 6, 1, 2, 0]],
  heart: [[3, 3, 2, 2, 0], [7, 3, 2, 2, 0], [2, 4, 8, 3, 0], [3, 7, 6, 1, 0], [4, 8, 4, 1, 0], [5, 9, 2, 1, 0]],
  clock: [[4, 2, 4, 1, 0], [3, 3, 6, 6, 0], [4, 9, 4, 1, 0], [5, 4, 1, 3, 1], [6, 6, 2, 1, 1]],
  book: [[2, 3, 8, 6, 0], [3, 4, 6, 4, 1], [5, 3, 1, 6, 0]],
  quran: [[3, 2, 6, 8, 0], [4, 3, 4, 6, 1], [5, 4, 2, 1, 0], [5, 6, 2, 1, 0]],
  dua: [[3, 3, 6, 6, 0], [4, 4, 4, 4, 1], [5, 5, 2, 2, 0]],
  asma: [[5, 1, 2, 2, 0], [3, 4, 6, 2, 0], [2, 6, 8, 2, 0], [3, 8, 2, 2, 0], [7, 8, 2, 2, 0]],
  schedule: [[2, 2, 8, 8, 0], [3, 3, 6, 6, 1], [4, 4, 1, 1, 0], [7, 4, 1, 1, 0], [4, 7, 4, 1, 0]],
  guide: [[2, 2, 3, 8, 0], [6, 2, 3, 8, 0], [5, 4, 1, 1, 1], [5, 6, 1, 1, 1]],
  people: [[3, 1, 2, 2, 0], [2, 3, 4, 4, 0], [7, 2, 2, 2, 1], [6, 4, 4, 3, 1], [2, 8, 8, 2, 0]],
  warning: [[5, 1, 2, 1, 0], [4, 2, 4, 1, 0], [3, 4, 6, 4, 0], [2, 8, 8, 2, 0], [5, 4, 2, 2, 1]],
  parent: [[4, 1, 4, 4, 0], [3, 5, 6, 5, 0], [2, 8, 2, 2, 1], [8, 8, 2, 2, 1]],
  back: [[6, 2, 2, 2, 0], [5, 4, 2, 2, 0], [4, 6, 2, 2, 0], [5, 8, 2, 2, 0], [6, 10, 2, 1, 0]],
  next: [[4, 2, 2, 2, 0], [5, 4, 2, 2, 0], [6, 6, 2, 2, 0], [5, 8, 2, 2, 0], [4, 10, 2, 1, 0]],
  moon: [[5, 1, 3, 1, 0], [3, 2, 5, 8, 0], [5, 10, 3, 1, 0], [2, 4, 2, 4, 1]],
};

const iconCache = new Map<string, string>();
export function iconURL(key: string, color = '#9db8ac', second = '#35c79c'): string {
  const ck = key + color + second;
  const hit = iconCache.get(ck);
  if (hit) return hit;
  const rects = ICONS[key] || ICONS.star;
  const body = rects
    .map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c === 1 ? second : color}"/>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges" width="48" height="48">${body}</svg>`;
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  iconCache.set(ck, url);
  return url;
}

// ---------- furniture art (16x16) ----------
const FURN: Record<string, [string, string, string]> = {
  plant: ['#4f9a5a', '#3a7a44', '#b07a3a'],
  clock: ['#e8e2c8', '#8a8f8a', '#f2a93b'],
  rug: ['#b05a6a', '#8a4250', '#e0b060'],
  chair: ['#a0763f', '#7a5628', '#e0c070'],
  lamp: ['#e8c860', '#c9a040', '#8a8f8a'],
  table: ['#a0763f', '#7a5628', '#c9a060'],
  shelf: ['#8a5a2b', '#6a4020', '#d9a441'],
  frame: ['#c9b04a', '#8a7a2a', '#e8e2c8'],
  sofa: ['#6a8a8f', '#4a6a6f', '#a0c0b0'],
  aquarium: ['#4a8ab0', '#2a6a90', '#f2a93b'],
  tv: ['#2a3a4a', '#1a2a38', '#6ab0d0'],
  desklamp: ['#e8c860', '#c9a040', '#8a8f8a'],
  shirt: ['#d95f76', '#b04a5e', '#e8e2c8'],
  toys: ['#d9a441', '#b07a2a', '#4a8ab0'],
  desk: ['#a0763f', '#7a5628', '#c9a060'],
  wardrobe: ['#8a5a2b', '#6a4020', '#c9a060'],
  bed: ['#6a4a8a', '#4a3060', '#e8e2c8'],
  cushion: ['#d9a441', '#b07a2a', '#e8c860'],
  lantern: ['#e8c860', '#c9a040', '#8a8f8a'],
  prayer: ['#4f7a8a', '#3a5f6a', '#e0c070'],
  quran: ['#2a6a4a', '#1a4a34', '#e8c860'],
  telescope: ['#8a8f8a', '#5a5f5a', '#f2a93b'],
};
const furnCache = new Map<string, string>();
export function furnitureURL(k: string, px = 64): string {
  const ck = k + px;
  const hit = furnCache.get(ck);
  if (hit) return hit;
  const [c1, c2, c3] = FURN[k] || ['#8a8f8a', '#5a5f5a', '#e8e2c8'];
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let body = '';
  switch (k) {
    case 'plant': body = R(7, 2, 2, 8, c1) + R(4, 4, 3, 2, c1) + R(9, 3, 3, 2, c1) + R(5, 10, 6, 4, c3); break;
    case 'clock': body = R(3, 2, 10, 10, c1) + R(4, 3, 8, 8, '#fffdf7') + R(7, 5, 1, 4, c2) + R(7, 8, 3, 1, c3); break;
    case 'rug': body = R(1, 4, 14, 8, c1) + R(2, 5, 12, 2, c2) + R(3, 8, 10, 2, c3); break;
    case 'chair': body = R(3, 3, 10, 2, c1) + R(4, 5, 8, 5, c2) + R(4, 10, 2, 4, c1) + R(10, 10, 2, 4, c1); break;
    case 'lamp': body = R(7, 1, 2, 4, c3) + R(4, 5, 8, 2, c1) + R(5, 7, 6, 1, c2); break;
    case 'table': body = R(2, 6, 12, 2, c1) + R(3, 8, 2, 6, c2) + R(11, 8, 2, 6, c2); break;
    case 'shelf': body = R(2, 2, 12, 12, c1) + R(3, 4, 10, 1, c3) + R(3, 8, 10, 1, c3) + R(3, 12, 10, 1, c3) + R(6, 5, 4, 1, c3); break;
    case 'frame': body = R(2, 2, 12, 10, c2) + R(3, 3, 10, 8, c3) + R(6, 4, 1, 6, c2) + R(8, 4, 1, 6, c2); break;
    case 'sofa': body = R(2, 5, 12, 6, c1) + R(3, 3, 10, 3, c2) + R(1, 6, 2, 5, c2) + R(13, 6, 2, 5, c2) + R(4, 7, 8, 2, c3); break;
    case 'aquarium': body = R(2, 3, 12, 9, c1) + R(3, 4, 10, 7, c2) + R(5, 7, 2, 1, c3) + R(9, 5, 2, 1, c3); break;
    case 'tv': body = R(1, 3, 14, 9, c1) + R(2, 4, 12, 7, c2) + R(4, 6, 8, 3, c3) + R(6, 12, 4, 2, c1); break;
    case 'desklamp': body = R(7, 2, 2, 6, c3) + R(4, 1, 8, 2, c1) + R(4, 9, 8, 2, c2) + R(5, 11, 6, 2, c3); break;
    case 'shirt': body = R(5, 2, 6, 3, c1) + R(3, 4, 10, 3, c1) + R(2, 4, 2, 5, c1) + R(12, 4, 2, 5, c1) + R(6, 5, 4, 2, c3); break;
    case 'toys': body = R(3, 8, 4, 4, c1) + R(9, 6, 4, 6, c3) + R(6, 3, 3, 3, c1); break;
    case 'desk': body = R(1, 5, 14, 2, c1) + R(2, 7, 2, 7, c2) + R(12, 7, 2, 7, c2) + R(5, 2, 6, 3, c3); break;
    case 'wardrobe': body = R(2, 1, 12, 13, c1) + R(3, 2, 5, 11, c2) + R(9, 2, 4, 11, c2) + R(7, 7, 1, 2, c3); break;
    case 'bed': body = R(1, 5, 14, 8, c1) + R(2, 3, 6, 4, c3) + R(2, 6, 12, 5, c2) + R(1, 12, 2, 2, c1) + R(13, 12, 2, 2, c1); break;
    case 'cushion': body = R(3, 5, 10, 7, c1) + R(4, 6, 8, 2, c3) + R(3, 12, 10, 1, c2); break;
    case 'lantern': body = R(6, 2, 4, 1, c3) + R(5, 3, 6, 8, c1) + R(6, 4, 4, 6, c2) + R(5, 11, 6, 1, c3); break;
    case 'prayer': body = R(2, 4, 12, 8, c1) + R(3, 5, 10, 2, c3) + R(7, 7, 2, 4, c2); break;
    case 'quran': body = R(3, 3, 10, 10, c1) + R(4, 4, 8, 8, c3) + R(6, 5, 1, 6, c2) + R(9, 5, 1, 6, c2); break;
    case 'telescope': body = R(4, 2, 8, 3, c3) + R(10, 4, 3, 2, c1) + R(7, 5, 2, 6, c2) + R(5, 11, 6, 2, c1); break;
    default: body = R(3, 3, 10, 10, c1);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" width="${px}" height="${px}">${body}</svg>`;
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  furnCache.set(ck, url);
  return url;
}


// ---------- item art (16x16) ----------
const ITEM_ART: Record<string, string[]> = {
  carrot: ['#e08a2e', '#4f9a5a', '#e8a040'],
  milk: ['#f4f4ee', '#9dc6e0', '#d94a5a'],
  cake: ['#e8c860', '#b0703a', '#d95f76'],
  fish: ['#9fb3c8', '#6a8ab0', '#e8e2c8'],
  dates: ['#8a4a2a', '#b07a3a', '#e0c070'],
  soap: ['#9dc6e0', '#e8e2c8', '#5b9bd5'],
  ball: ['#d95f76', '#f4f4ee', '#e8c860'],
  pill: ['#e8e2c8', '#35c79c', '#d95f76'],
};
const itemCache = new Map<string, string>();
export function itemURL(key: string, px = 48): string {
  const ck = key + px;
  if (itemCache.has(ck)) return itemCache.get(ck)!;
  const [c1, c2, c3] = ITEM_ART[key] || ['#8a8f8a', '#5a5f5a', '#e8e2c8'];
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let body = '';
  switch (key) {
    case 'carrot': body = R(6, 4, 4, 4, c1) + R(5, 8, 6, 3, c3) + R(7, 11, 2, 3, c3) + R(9, 2, 3, 2, c2) + R(5, 2, 3, 2, c2); break;
    case 'milk': body = R(5, 3, 6, 10, c1) + R(6, 1, 4, 2, c2) + R(5, 8, 6, 2, c2) + R(7, 4, 2, 2, c3); break;
    case 'cake': body = R(3, 7, 10, 6, c2) + R(4, 4, 8, 3, c1) + R(6, 2, 1, 2, c3) + R(6, 8, 1, 2, c3); break;
    case 'fish': body = R(4, 6, 8, 4, c1) + R(2, 5, 3, 6, c2) + R(11, 5, 2, 2, c2) + R(11, 9, 2, 2, c2) + R(9, 7, 1, 1, '#10201a'); break;
    case 'dates': body = R(6, 5, 4, 8, c1) + R(7, 7, 2, 3, c2) + R(5, 4, 2, 3, c3) + R(9, 4, 2, 3, c3); break;
    case 'soap': body = R(4, 6, 8, 5, c1) + R(5, 7, 6, 1, '#ffffff') + R(6, 5, 4, 1, c2); break;
    case 'ball': body = R(5, 4, 6, 7, c1) + R(4, 5, 8, 5, c1) + R(6, 6, 2, 2, c2) + R(9, 8, 2, 2, c3); break;
    case 'pill': body = R(4, 6, 8, 4, c1) + R(4, 6, 4, 4, c2) + R(6, 7, 1, 2, c3); break;
    default: body = R(4, 4, 8, 8, c1);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" width="${px}" height="${px}">${body}</svg>`;
  const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  itemCache.set(ck, url);
  return url;
}
