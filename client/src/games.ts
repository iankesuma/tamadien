import type { Character } from '../../shared/src/characters';
import type { GameId, Phase } from '../../shared/src/types';
import { HIJAIYAH } from '../../shared/src/learning';
import { shade, THEME_COLORS } from './pixel';

export interface GApi {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  score: number;
  add(n: number): void;
  snd(k: string): void;
  end(): void;
  finished: boolean;
  color: string;
  charName: string;
  char: Character;
  phase: Phase;
}

export interface Game {
  start(a: GApi): void;
  update(dt: number, a: GApi): void;
  draw(a: GApi): void;
  tap?(x: number, y: number, kind: 'down' | 'up' | 'move', a: GApi): void;
  hint?: string;
}

const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const STAR_ROWS = ['...X...', '..XXX..', 'XXXXXXX', '.XXXXX.', '..XXX..', '.XX.XX.', '.X...X.'];
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, c = '#f2a93b') {
  const cell = (r * 2) / 7;
  g.fillStyle = c;
  STAR_ROWS.forEach((row, j) => {
    for (let i = 0; i < 7; i++) {
      if (row[i] === 'X') g.fillRect(Math.round(x - r + i * cell), Math.round(y - r + j * cell), Math.ceil(cell), Math.ceil(cell));
    }
  });
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillRect(Math.round(x - cell * 0.5), Math.round(y - cell * 1.5), Math.ceil(cell), Math.ceil(cell));
}

function petBlock(g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  g.fillStyle = color;
  g.fillRect(x - s, y - s, s * 2, s * 1.6);
  g.fillStyle = shade(color, -40);
  g.fillRect(x - s, y + s * 0.6, s * 0.8, s * 0.5);
  g.fillRect(x + s * 0.2, y + s * 0.6, s * 0.8, s * 0.5);
  g.fillStyle = '#10201a';
  g.fillRect(x + s * 0.1, y - s * 0.5, s * 0.35, s * 0.35);
  g.fillRect(x + s * 0.55, y - s * 0.5, s * 0.35, s * 0.35);
  g.fillStyle = shade(color, 40);
  g.fillRect(x - s * 0.6, y - s * 0.2, s * 0.7, s * 0.4);
}

function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, size = 16, color = '#eef7f1', align: CanvasTextAlign = 'center') {
  g.fillStyle = color;
  g.font = `800 ${size}px "Baloo 2", system-ui, sans-serif`;
  g.textAlign = align;
  g.fillText(text, x, y);
  g.textAlign = 'left';
}

function bg(g: CanvasRenderingContext2D, W: number, H: number, top: string, bottom: string) {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, top);
  grd.addColorStop(1, bottom);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- Ketapel
function makeKetapel(): Game {
  let shots = 5, target: { x: number; y: number; r: number } | null = null, flying: any = null, aiming = false, aim = { x: 0, y: 0 }, sx = 0, sy = 0, ending = false;
  const newTarget = (a: GApi) => { target = { x: rnd(a.W - 70, 100), y: rnd(a.H * 0.55, 90), r: 22 }; };
  return {
    hint: 'Tarik ketapel lalu lepas untuk menembak',
    start(a) { sx = a.W * 0.18; sy = a.H * 0.72; newTarget(a); },
    tap(x, y, kind, a) {
      if (kind === 'down') { aiming = true; aim = { x, y }; }
      else if (kind === 'move' && aiming) aim = { x, y };
      else if (kind === 'up' && aiming) {
        aiming = false;
        flying = { x: sx, y: sy, vx: (sx - aim.x) * 3.2, vy: (sy - aim.y) * 3.2, t: 0 };
        a.snd('swoosh');
        shots--;
      }
    },
    update(dt, a) {
      if (!flying) return;
      flying.vy += 900 * dt;
      flying.x += flying.vx * dt;
      flying.y += flying.vy * dt;
      if (target) {
        const d = Math.hypot(flying.x - target.x, flying.y - target.y);
        if (d < target.r + 8) {
          a.add(6); a.snd('star');
          flying = null;
          if (shots > 0) newTarget(a); else target = null;
          return;
        }
      }
      if (flying && (flying.y > a.H + 40 || flying.x > a.W + 40 || flying.x < -40)) {
        flying = null;
        if (shots > 0) newTarget(a);
      }
      if (shots <= 0 && !flying && !ending) { ending = true; setTimeout(() => a.end(), 500); }
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#123a2f', '#07160f');
      for (let i = 0; i < 18; i++) {
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillRect((i * 97) % a.W, (i * 53) % (a.H * 0.5), 2, 2);
      }
      g.fillStyle = '#2a2118';
      g.fillRect(0, a.H - 40, a.W, 40);
      if (target) {
        star(g, target!.x, target!.y, 16);
        g.strokeStyle = 'rgba(242,169,59,0.5)';
        g.lineWidth = 2;
        g.beginPath(); g.arc(target!.x, target!.y, target!.r + 6, 0, Math.PI * 2); g.stroke();
      }
      const bx = aiming ? aim.x : sx;
      const by = aiming ? aim.y : sy;
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(sx - 12, sy + 18); g.lineTo(bx, by); g.lineTo(sx + 12, sy + 18); g.stroke();
      g.fillStyle = '#4a3826'; g.fillRect(sx - 4, sy + 6, 8, 30);
      if (flying) { g.fillStyle = '#f2a93b'; g.fillRect(flying.x - 5, flying.y - 5, 10, 10); }
      label(g, `Sisa lemparan: ${shots}`, 14, 28, 15, '#bfe3d2', 'left');
      label(g, `Skor ${a.score}`, a.W - 14, 28, 15, '#f2a93b', 'right');
      if (shots <= 0 && !flying) label(g, 'Selesai!', a.W / 2, a.H / 2, 26, '#35c79c');
    },
  };
}

// ---------------------------------------------------------------- Mancing
function makeMancing(): Game {
  type Fish = { v: number; name: string; color: string };
  const FISH: Fish[] = [
    { v: 4, name: 'Ikan Kecil', color: '#7ab0d0' }, { v: 7, name: 'Ikan Sedang', color: '#35c79c' },
    { v: 10, name: 'Ikan Besar', color: '#f2a93b' }, { v: 16, name: 'Ikan Emas', color: '#e8c860' },
    { v: 1, name: 'Sepatu Bekas', color: '#8a7a66' },
  ];
  let round = 0, state: 'idle' | 'wait' | 'bite' | 'result' = 'idle', timer = 0, bite = 0, fish: Fish | null = null, msg = 'Ketuk untuk melempar';
  let caught = 0;
  return {
    hint: 'Ketuk saat ikan menggigit (1,1 detik)',
    start() {},
    tap(_x, _y, kind, a) {
      if (kind !== 'down') return;
      if (state === 'idle') {
        round++; state = 'wait'; timer = 0; bite = rnd(2.4, 0.8); fish = FISH[Math.floor(Math.random() * FISH.length)];
        msg = 'Menunggu gigitan…'; a.snd('water');
      } else if (state === 'bite') {
        state = 'result'; timer = 0; caught++;
        a.add(fish!.v); a.snd(fish!.v >= 10 ? 'coin_big' : 'coin');
        msg = `${fish!.name} +${fish!.v}`;
      }
    },
    update(dt, a) {
      if (state === 'wait') {
        timer += dt;
        if (timer >= bite) { state = 'bite'; timer = 0; msg = 'GIGIT! Ketuk!'; a.snd('whistle'); }
      } else if (state === 'bite') {
        timer += dt;
        if (timer > 1.1) { state = 'result'; timer = 0; msg = 'Ikan lepas…'; a.snd('lose'); }
      } else if (state === 'result') {
        timer += dt;
        if (timer > 1.1) {
          state = 'idle';
          if (round >= 5) a.end(); else msg = 'Ketuk untuk melempar';
        }
      }
      void a;
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#0d3a52', '#061a26');
      g.fillStyle = '#1a3d33';
      g.fillRect(0, a.H * 0.68, a.W, a.H * 0.32);
      g.fillStyle = '#2a6a5a';
      g.fillRect(0, a.H * 0.68, a.W, 6);
      petBlock(g, a.W * 0.3, a.H * 0.6, 20, a.color);
      g.strokeStyle = '#e8e2c8'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(a.W * 0.3 + 18, a.H * 0.62); g.lineTo(a.W * 0.72, a.H * 0.42); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.fillRect(a.W * 0.72 - 3, a.H * 0.42 + 10, 6, 6);
      if (state === 'bite') {
        star(g, a.W * 0.72, a.H * 0.42 + 40, 8, '#e8c860');
        label(g, 'GIGIT!', a.W / 2, a.H * 0.3, 30, '#f2a93b');
      }
      label(g, `Ronde ${Math.min(round, 5)}/5 · ${msg}`, a.W / 2, 34, 17, '#dff3e9');
      label(g, `Skor ${a.score}`, a.W - 14, a.H - 16, 16, '#f2a93b', 'right');
      label(g, `Tertangkap ${caught}`, 14, a.H - 16, 14, '#bfe3d2', 'left');
    },
  };
}

// ---------------------------------------------------------------- Dungeon
function makeDungeon(): Game {
  const ENEMIES = [
    { name: 'Slime Malas', hp: 30, atk: [3, 6], reward: 12, color: '#6ab07a' },
    { name: 'Goblin Ngantuk', hp: 45, atk: [5, 9], reward: 18, color: '#8ab04a' },
    { name: 'Raja Lupa', hp: 65, atk: [7, 12], reward: 26, color: '#b07a4a' },
    { name: 'Raksasa Tidur', hp: 90, atk: [9, 15], reward: 40, color: '#8a5a8a' },
  ];
  const mult = { Telur: 0, Bayi: 0.6, Remaja: 0.85, Dewasa: 1.15 } as Record<string, number>;
  let idx = 0, ehp = 30, php = 40, maxHp = 40, atkAnim = 0, msg = 'Serang monster malas!', potions = 2, collected = 0, over = false, who: 'p' | 'e' | '' = '';
  const enemy = () => ENEMIES[Math.min(idx, 3)];
  const resetEnemy = () => { ehp = enemy().hp; };
  return {
    hint: 'Serang, bertahan, atau minum ramuan',
    start(a) { maxHp = a.phase === 'Dewasa' ? 70 : a.phase === 'Remaja' ? 55 : 40; php = maxHp; resetEnemy(); },
    tap(x, y, kind, a) {
      if (kind !== 'down' || over) return;
      const H = a.H;
      if (y > H - 90) {
        if (x < a.W / 3) attack(a);
        else if (x < (a.W * 2) / 3) block(a);
        else potion(a);
      }
    },
    update(dt, a) {
      if (over) return;
      if (atkAnim > 0) atkAnim -= dt;
      void a;
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#241a3a', '#0c0a16');
      g.fillStyle = '#2a2038'; g.fillRect(0, a.H * 0.62, a.W, a.H * 0.38);
      for (let i = 0; i < 6; i++) { g.fillStyle = '#3a2c48'; g.fillRect(i * (a.W / 6) + 8, a.H * 0.62 - 20, 6, 20); }
      petBlock(g, a.W * 0.28, a.H * 0.56, 24, a.color);
      const e = enemy();
      g.fillStyle = e.color;
      const ex = a.W * 0.72, ey = a.H * 0.54;
      g.fillRect(ex - 26, ey - 30, 52, 52);
      g.fillStyle = '#10201a';
      g.fillRect(ex - 14, ey - 16, 8, 8); g.fillRect(ex + 6, ey - 16, 8, 8);
      g.fillStyle = shade(e.color, -40);
      g.fillRect(ex - 26, ey + 10, 52, 12);
      if (atkAnim > 0) { label(g, who === 'p' ? 'DUAR!' : 'Awas!', ex - 40, ey - 50, 20, '#f2a93b'); }
      // HP bars
      g.fillStyle = '#0b1a14'; g.fillRect(12, 16, a.W * 0.4, 12);
      g.fillStyle = '#35c79c'; g.fillRect(12, 16, a.W * 0.4 * cl(php / maxHp, 0, 1), 12);
      g.fillStyle = '#0b1a14'; g.fillRect(a.W * 0.52, 16, a.W * 0.44, 12);
      g.fillStyle = '#e77f92'; g.fillRect(a.W * 0.52, 16, a.W * 0.44 * cl(ehp / e.hp, 0, 1), 12);
      label(g, 'Kamu', 12, 46, 12, '#bfe3d2', 'left');
      label(g, e.name, a.W - 12, 46, 12, '#ffd0d8', 'right');
      label(g, msg, a.W / 2, a.H * 0.28, 15, '#dff3e9');
      // buttons
      const by = a.H - 70;
      const btns: [string, string][] = [['Serang', '#c94a5a'], ['Bertahan', '#3f7fbf'], [`Ramuan ${potions}`, '#4a8a5a']];
      btns.forEach(([t, c], i) => {
        const bw = a.W / 3 - 12, bx = 6 + i * (a.W / 3);
        g.fillStyle = c; g.fillRect(bx, by, bw, 46);
        label(g, t, bx + bw / 2, by + 30, 15, '#fffdf7');
      });
    },
  };

  function attack(a: GApi) {
    const dmg = Math.round((8 + Math.floor(Math.random() * 6)) * (mult[a.phase] || 0.6)) + 2;
    ehp -= dmg; atkAnim = 0.4; who = 'p'; a.snd('play'); msg = `Seranganmu ${dmg}!`;
    if (ehp <= 0) {
      collected += enemy().reward;
      a.add(enemy().reward);
      idx++;
      a.snd('win');
      if (idx >= 4) { over = true; msg = 'Semua monster kalah!'; setTimeout(() => a.end(), 700); return; }
      resetEnemy(); msg = `${ENEMIES[idx - 1].name} kalah! +${ENEMIES[idx - 1].reward}`;
      php = Math.min(php + 12, maxHp);
    } else setTimeout(() => enemyHit(a, false), 380);
  }
  function block(a: GApi) { atkAnim = 0.4; who = 'e'; a.snd('verify'); msg = 'Bertahan — damage dibelah dua'; setTimeout(() => enemyHit(a, true), 300); }
  function potion(a: GApi) {
    if (potions <= 0) { msg = 'Ramuan habis'; return; }
    potions--; php = Math.min(php + 22, maxHp); msg = 'Ramuan +22 HP'; a.snd('care');
  }
  function enemyHit(a: GApi, blocked: boolean) {
    const e = enemy();
    let dmg = Math.floor(rnd(e.atk[1] + 1, e.atk[0]));
    if (blocked) dmg = Math.max(1, Math.floor(dmg / 2));
    php -= dmg; atkAnim = 0.4; who = 'e'; msg = `Kena ${dmg} damage`;
    a.snd('wrong');
    if (php <= 0) {
      over = true; const half = Math.floor(collected / 2); msg = `Kalah… poin ${half}`;
      a.add(half - a.score);
      setTimeout(() => a.end(), 800);
    }
  }
}

// ---------------------------------------------------------------- Lari
function makeLari(): Game {
  let lane = 1, y = 0, jumping = false, sliding = false, speed = 17, dist = 0, stars = 0, obs: any[] = [], magnet = 0, over = false, t = 0;
  const LANE_X = (a: GApi, i: number) => a.W * (0.28 + i * 0.22);
  return {
    hint: 'Geser kiri/kanan · ketuk atas untuk lompat',
    start() { obs = []; },
    tap(x, y2, kind, a) {
      if (kind !== 'down' || over) return;
      const rel = x / a.W;
      if (y2 < a.H * 0.4) { jumping = true; a.snd('play'); return; }
      if (rel < 0.33) lane = Math.max(0, lane - 1);
      else if (rel > 0.66) lane = Math.min(2, lane + 1);
    },
    update(dt, a) {
      if (over) return;
      t += dt;
      speed = Math.min(52, 17 + dist / 90);
      dist += speed * dt;
      if (jumping) { y += 260 * dt; if (y > 70) { y = 70; jumping = false; } }
      else if (y > 0) y = Math.max(0, y - 320 * dt);
      if (magnet > 0) magnet -= dt;
      if (Math.random() < dt * (1.1 + speed / 40)) {
        obs.push({ z: 1, lane: Math.floor(Math.random() * 3), type: Math.random() < 0.68 ? 'rock' : 'star', gold: Math.random() < 0.25, hit: false });
      }
      for (const o of obs) {
        o.z -= speed * dt * 0.028;
        if (o.type === 'star' && magnet > 0) o.lane = lane;
        if (!o.hit && o.z < 0.1 && o.z > -0.02 && o.lane === lane) {
          if (o.type === 'rock') {
            if (y < 40) { over = true; a.snd('lose'); setTimeout(() => a.end(), 700); }
          } else {
            o.hit = true; stars += o.gold ? 2 : 1; a.snd('star');
          }
        }
        if (o.type === 'star' && Math.random() < 0.006) o.gold = true;
      }
      obs = obs.filter((o) => o.z > -0.1);
    },
    draw(a) {
      const g = a.ctx;
      const grd = g.createLinearGradient(0, 0, 0, a.H);
      grd.addColorStop(0, '#1b2a4a'); grd.addColorStop(0.55, '#2a4a5a'); grd.addColorStop(1, '#3a2c1f');
      g.fillStyle = grd; g.fillRect(0, 0, a.W, a.H);
      // pseudo-3D track
      const horizon = a.H * 0.34;
      g.fillStyle = '#3a2c1f';
      g.beginPath();
      g.moveTo(a.W * 0.34, horizon); g.lineTo(a.W * 0.66, horizon); g.lineTo(a.W * 1.1, a.H); g.lineTo(-a.W * 0.1, a.H);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(232,226,200,0.5)'; g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const lx = a.W * (0.28 + i * 0.22);
        g.beginPath(); g.moveTo(a.W * 0.5 + (lx - a.W * 0.5) * 0.25, horizon); g.lineTo(a.W * 0.5 + (lx - a.W * 0.5) * 1.9, a.H); g.stroke();
      }
      for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, horizon + i * ((a.H - horizon) / 10), a.W, 2); }
      // stars & rocks
      for (const o of obs) {
        const scale = cl(1 - o.z, 0, 1);
        const sx = a.W * 0.5 + (LANE_X(a, o.lane) - a.W * 0.5) * (0.3 + scale * 1.8);
        const sy = horizon + scale * (a.H - horizon);
        if (o.type === 'rock') {
          g.fillStyle = '#6a5a48'; g.fillRect(sx - 12 * scale, sy - 14 * scale, 24 * scale, 20 * scale);
        } else {
          star(g, sx, sy - 10 * scale, Math.max(3, 10 * scale), o.gold ? '#ffe08a' : '#f2a93b');
        }
      }
      // player
      const px = LANE_X(a, lane), py = a.H - 60 - y;
      petBlock(g, px, py, 16, a.color);
      if (magnet > 0) { g.strokeStyle = 'rgba(53,199,156,0.5)'; g.beginPath(); g.arc(px, py, 40, 0, Math.PI * 2); g.stroke(); }
      label(g, `Skor ${a.score}`, a.W - 14, a.H - 16, 15, '#f2a93b', 'right');
      label(g, `Kecepatan ${Math.round(speed)}`, 14, a.H - 16, 13, '#bfe3d2', 'left');
      label(g, `Bintang ${stars}`, a.W - 14, 26, 13, '#e8e2c8', 'right');
      if (over) label(g, 'Nabrak! Selesai', a.W / 2, a.H / 2, 24, '#e77f92');
    },
  };
}

// ---------------------------------------------------------------- Tangkap
function makeTangkap(): Game {
  let t = 0, basket = 0.5, items: any[] = [], caught = 0;
  return {
    hint: 'Geser untuk menangkap bintang',
    start() { items = []; }, 
    tap(x, _y, kind, a) { if (kind === 'down' || kind === 'move') basket = cl(x / a.W, 0.08, 0.92); },
    update(dt, a) {
      t += dt;
      if (t > 30) { a.end(); return; }
      if (Math.random() < dt * 3.2) items.push({ x: rnd(a.W - 30, 30), y: -10, v: rnd(140, 80), kind: Math.random() < 0.56 ? 'star' : Math.random() < 0.7 ? 'gold' : 'storm' });
      const bx = basket * a.W;
      for (const it of items) {
        it.y += it.v * dt;
        if (!it.done && it.y > a.H - 96 && it.y < a.H - 40 && Math.abs(it.x - bx) < 44) {
          it.done = true;
          if (it.kind === 'storm') { a.add(-3); a.snd('wrong'); }
          else { a.add(it.kind === 'gold' ? 5 : 2); caught++; a.snd('coin'); }
        }
      }
      items = items.filter((i) => !i.done && i.y < a.H + 20);
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#152a4a', '#0a1220');
      for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect((i * 71) % a.W, (i * 41) % a.H, 2, 2); }
      for (const it of items) {
        if (it.kind === 'storm') {
          g.fillStyle = '#5a6a8a';
          g.beginPath(); g.arc(it.x, it.y, 12, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#8a9ab0'; g.fillRect(it.x - 10, it.y - 2, 20, 6);
        } else star(g, it.x, it.y, it.kind === 'gold' ? 12 : 9, it.kind === 'gold' ? '#ffe08a' : '#f2a93b');
      }
      g.fillStyle = '#8a5a2b';
      g.fillRect(basket * a.W - 40, a.H - 80, 80, 18);
      g.fillStyle = '#a0763f';
      g.fillRect(basket * a.W - 34, a.H - 62, 68, 16);
      petBlock(g, basket * a.W, a.H - 44, 14, a.color);
      label(g, `⏱ ${Math.max(0, Math.ceil(30 - t))}s`, 14, 28, 16, '#bfe3d2', 'left');
      label(g, `Skor ${a.score}`, a.W - 14, 28, 16, '#f2a93b', 'right');
    },
  };
}

// ---------------------------------------------------------------- Memori
function makeMemori(): Game {
  const N = 6;
  let cards: { v: number; open: boolean; done: boolean }[] = [], first = -1, errors = 0, t = 0, lock = 0, found = 0;
  const emojis = ['🌙', '⭐', '🕌', '📖', '🌿', '💧'];
  const init = () => {
    cards = [...Array(N).keys(), ...Array(N).keys()].map((v) => ({ v, open: false, done: false }));
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  };
  return {
    hint: 'Cocokkan 6 pasang kartu (90 detik)',
    start() { init(); },
    tap(x, y, kind, a) {
      if (kind !== 'down' || lock > 0) return;
      const cols = 3, cw = (a.W - 32) / cols, ch = Math.min(112, (a.H - 150) / 4);
      const cx = Math.floor((x - 16) / cw), cy = Math.floor((y - 96) / ch);
      const i = cy * cols + cx;
      if (cx < 0 || cx >= cols || i < 0 || i >= cards.length || cards[i].open || cards[i].done) return;
      cards[i].open = true; a.snd('tap');
      if (first < 0) { first = i; return; }
      const j = first;
      if (cards[j].v === cards[i].v) {
        cards[j].done = cards[i].done = true; first = -1; found++; a.add(0); a.snd('right');
        if (found === N) { const s = Math.max(12, 30 - 2 * errors); a.add(s); setTimeout(() => a.end(), 600); }
      } else {
        errors++; lock = 0.7; a.snd('wrong');
        setTimeout(() => { cards[j].open = false; cards[i].open = false; first = -1; lock = 0; }, 700);
      }
    },
    update(dt, a) { t += dt; if (t > 90) { a.add(found * 4); a.end(); } },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#1a3a30', '#0a1a14');
      const cols = 3, cw = (a.W - 32) / cols, ch = Math.min(112, (a.H - 150) / 4);
      label(g, `⏱ ${Math.max(0, Math.ceil(90 - t))}s · pasangan ${found}/6 · salah ${errors}`, a.W / 2, 30, 14, '#bfe3d2');
      cards.forEach((c, i) => {
        const x = 16 + (i % cols) * cw, y = 96 + Math.floor(i / cols) * ch;
        g.fillStyle = c.done ? '#1d4a3c' : c.open ? '#fdf6e9' : '#1a3d33';
        g.fillRect(x + 4, y + 4, cw - 12, ch - 12);
        g.strokeStyle = '#35c79c'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, cw - 12, ch - 12);
        if (c.open || c.done) label(g, emojis[c.v], x + cw / 2, y + ch / 2 + 10, 30, '#1b2a24');
        else label(g, '?', x + cw / 2, y + ch / 2 + 8, 26, '#35c79c');
      });
      label(g, `Skor ${a.score}`, a.W - 14, a.H - 14, 14, '#f2a93b', 'right');
    },
  };
}

// ---------------------------------------------------------------- Hijaiyah
function makeHijaiyah(): Game {
  let q = 0, opts: { ar: string; latin: string }[] = [], answer = '', msg = '', t = 0;
  const next = () => {
    const idx = Math.floor(Math.random() * HIJAIYAH.length);
    const correct = HIJAIYAH[idx];
    answer = correct.latin;
    const pool = HIJAIYAH.filter((h) => h.latin !== correct.latin).sort(() => Math.random() - 0.5).slice(0, 3);
    opts = [...pool, correct].sort(() => Math.random() - 0.5);
  };
  return {
    hint: 'Tebak nama huruf hijaiyah',
    start() { q = 1; next(); },
    tap(x, y, kind, a) {
      if (kind !== 'down' || q > 10 || msg) return;
      if (y < a.H * 0.5) return;
      const i = Math.floor((y - a.H * 0.52) / 56);
      if (i < 0 || i >= 4) return;
      if (opts[i].latin === answer) { a.add(3); msg = 'Benar! +3'; a.snd('right'); }
      else { msg = `Salah — jawabannya ${answer}`; a.snd('wrong'); }
      setTimeout(() => {
        msg = '';
        q++;
        if (q > 10) a.end(); else next();
      }, 900);
    },
    update(dt, a) { t += dt; void a; void t; },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#1d2f4a', '#0a1020');
      label(g, `Soal ${Math.min(q, 10)}/10 · skor ${a.score}`, a.W / 2, 28, 14, '#bfe3d2');
      g.fillStyle = '#fdf6e9';
      g.fillRect(a.W * 0.2, 50, a.W * 0.6, a.H * 0.32);
      label(g, HIJAIYAH.find((h) => h.latin === answer)?.ar || '?', a.W / 2, 50 + a.H * 0.22, 64, '#1b2a24');
      opts.forEach((o, i) => {
        const y = a.H * 0.52 + i * 56;
        g.fillStyle = '#1a3d33'; g.fillRect(20, y, a.W - 40, 46);
        g.strokeStyle = '#265043'; g.strokeRect(20, y, a.W - 40, 46);
        label(g, o.latin, a.W / 2, y + 31, 20, '#eef7f1');
      });
      if (msg) label(g, msg, a.W / 2, a.H * 0.47, 16, '#f2a93b');
    },
  };
}

// ---------------------------------------------------------------- Tupai
function makeTupai(): Game {
  let t = 0, holes: any[] = [], msg = '';
  const spawn = (a: GApi) => {
    const i = Math.floor(Math.random() * 9);
    if (holes.find((h) => h.i === i && h.life > 0)) return;
    const kind = Math.random() < 0.6 ? 'tupai' : Math.random() < 0.7 ? 'gold' : 'monster';
    holes = holes.filter((h) => h.i !== i);
    holes.push({ i, life: rnd(1.6, 0.9), kind });
  };
  return {
    hint: 'Ketuk tupai (+2), emas (+5), hindari monster',
    start() { holes = []; },
    tap(x, y, kind, a) {
      if (kind !== 'down') return;
      const cols = 3, cw = (a.W - 40) / cols, ch = (a.H - 140) / 3;
      const cx = Math.floor((x - 20) / cw), cy = Math.floor((y - 80) / ch);
      if (cx < 0 || cx >= 3 || cy < 0 || cy >= 3) return;
      const i = cy * 3 + cx;
      const h = holes.find((z) => z.i === i && z.life > 0);
      if (!h) return;
      h.life = 0;
      if (h.kind === 'monster') { a.add(-3); a.snd('wrong'); msg = 'Monster! -3'; }
      else { a.add(h.kind === 'gold' ? 5 : 2); a.snd('coin'); msg = h.kind === 'gold' ? 'Emas! +5' : '+2'; }
    },
    update(dt, a) {
      t += dt;
      if (t > 30) { a.end(); return; }
      if (Math.random() < dt * 2.2) spawn(a);
      for (const h of holes) h.life -= dt;
      holes = holes.filter((h) => h.life > 0);
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#1a3a2a', '#0a1610');
      label(g, `⏱ ${Math.max(0, Math.ceil(30 - t))}s · skor ${a.score}`, a.W / 2, 30, 15, '#bfe3d2');
      const cols = 3, cw = (a.W - 40) / cols, ch = (a.H - 140) / 3;
      for (let i = 0; i < 9; i++) {
        const x = 20 + (i % 3) * cw, y = 80 + Math.floor(i / 3) * ch;
        g.fillStyle = '#2a2118'; g.fillRect(x + 6, y + ch * 0.42, cw - 12, ch * 0.4);
        g.fillStyle = '#4a3826'; g.fillRect(x + 6, y + ch * 0.42, cw - 12, 6);
        const h = holes.find((z) => z.i === i);
        if (h) {
          if (h.kind === 'monster') { g.fillStyle = '#8a4a6a'; g.fillRect(x + cw * 0.28, y + ch * 0.16, cw * 0.44, ch * 0.42); }
          else {
            g.fillStyle = h.kind === 'gold' ? '#e8c860' : '#b0703a';
            g.fillRect(x + cw * 0.3, y + ch * 0.2, cw * 0.4, ch * 0.36);
            g.fillStyle = '#10201a';
            g.fillRect(x + cw * 0.38, y + ch * 0.3, 4, 4); g.fillRect(x + cw * 0.52, y + ch * 0.3, 4, 4);
          }
        }
      }
      if (msg) label(g, msg, a.W / 2, a.H - 40, 16, '#f2a93b');
    },
  };
}

// ---------------------------------------------------------------- Ular
function makeUlar(): Game {
  const COLS = 20, ROWS = 12;
  let snake: { x: number; y: number }[] = [], dir = { x: 1, y: 0 }, starPos = { x: 12, y: 6 }, acc = 0, tick = 0.15, over = false;
  const place = () => { starPos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; };
  return {
    hint: 'Geser untuk belok · makan bintang +3',
    start() { snake = [{ x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }]; place(); },
    tap(x, y, kind, a) {
      if (kind === 'down') {
        const rel = (y - a.H * 0.5) / a.H;
        if (Math.abs(rel) > 0.18) { dir = rel < 0 ? { x: 0, y: -1 } : { x: 0, y: 1 }; }
        else if (x < a.W / 2) dir = { x: -1, y: 0 };
        else dir = { x: 1, y: 0 };
      }
    },
    update(dt, a) {
      if (over) return;
      acc += dt;
      while (acc >= tick) {
        acc -= tick;
        const head = { x: cl(snake[0].x + dir.x, 0, COLS - 1), y: cl(snake[0].y + dir.y, 0, ROWS - 1) };
        if (snake.some((s) => s.x === head.x && s.y === head.y)) { over = true; a.snd('lose'); a.end(); return; }
        snake.unshift(head);
        if (head.x === starPos.x && head.y === starPos.y) { a.add(3); a.snd('coin'); place(); } else snake.pop();
        if (a.score >= 30) { over = true; a.end(); return; }
      }
    },
    draw(a) {
      const g = a.ctx;
      bg(g, a.W, a.H, '#0f2a22', '#07130f');
      const pad = 12, cw = (a.W - pad * 2) / COLS, ch = (a.H - 90) / ROWS;
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i <= COLS; i++) { g.beginPath(); g.moveTo(pad + i * cw, 64); g.lineTo(pad + i * cw, 64 + ROWS * ch); g.stroke(); }
      for (let j = 0; j <= ROWS; j++) { g.beginPath(); g.moveTo(pad, 64 + j * ch); g.lineTo(pad + COLS * cw, 64 + j * ch); g.stroke(); }
      star(g, pad + starPos.x * cw + cw / 2, 64 + starPos.y * ch + ch / 2, Math.min(cw, ch) * 0.3);
      snake.forEach((s, i) => {
        g.fillStyle = i === 0 ? '#7be0bd' : shade(a.color, 10);
        g.fillRect(pad + s.x * cw + 1, 64 + s.y * ch + 1, cw - 2, ch - 2);
      });
      label(g, `Skor ${a.score} · target 30`, a.W / 2, 32, 15, '#bfe3d2');
    },
  };
}

export function makeGame(id: GameId): Game {
  switch (id) {
    case 'ketapel': return makeKetapel();
    case 'mancing': return makeMancing();
    case 'dungeon': return makeDungeon();
    case 'lari': return makeLari();
    case 'tangkap': return makeTangkap();
    case 'memori': return makeMemori();
    case 'hijaiyah': return makeHijaiyah();
    case 'tupai': return makeTupai();
    case 'ular': return makeUlar();
    default: return makeKetapel();
  }
}
