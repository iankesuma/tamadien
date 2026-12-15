import React, { useEffect, useRef, useState } from 'react';
import { GAMES, GAME_BY_ID, DAILY_GAME_CAP } from '../../../shared/src/catalog';
import { makeGame, type GApi } from '../games';
import { sound } from '../sound';
import { useApp, Pxi, Modal } from '../ui';
import { iconURL } from '../pixel';

const ART: Record<string, string> = {
  ketapel: 'star', mancing: 'water', dungeon: 'verify', lari: 'play', tangkap: 'star',
  memori: 'char', hijaiyah: 'book', tupai: 'shop', ular: 'garden',
};

export default function MainTab() {
  const { state, act, showToast } = useApp();
  const pet = state.pet;
  const [open, setOpen] = useState<string | null>(null);
  const lockedByRule = !!state.settings?.gamesLocked;
  const limit = Number(state.settings?.playLimitMin || 0);
  const usedMin = Number(state.settings?.playMinutes || 0);
  const limitReached = limit > 0 && usedMin >= limit;

  return (
    <div className="page">
      <div className="between">
        <h2 style={{ fontSize: 24 }}>Main</h2>
        <span className="pill">{DAILY_GAME_CAP}⭐ cap harian</span>
      </div>
      <p className="sub">Hadiah poin = XP · senang +5 · token sesi sekali pakai.</p>

      {lockedByRule && (
        <div className="card mt12" style={{ borderColor: 'var(--accent)' }}>
          <b>Main masih terkunci</b>
          <p className="sub mt8">Minta Ayah/Bunda memverifikasi minimal satu tugas hari ini. Setelah itu mini-game terbuka.</p>
        </div>
      )}
      {!lockedByRule && limit > 0 && (
        <div className="card mt12">
          <b>Main hari ini: {usedMin}/{limit} menit</b>
          <p className="sub mt8">Batas diatur orang tua di Mode Orang Tua → Kelola.</p>
        </div>
      )}

      <div className="gamegrid mt12">
        {GAMES.map((g) => {
          const locked = (g.eggLocked && pet.phase === 'Telur') || lockedByRule || limitReached;
          const reason = lockedByRule
            ? 'Menunggu verifikasi tugas hari ini'
            : limitReached
              ? 'Batas main hari ini habis'
              : 'Terbuka setelah telur menetas';
          return (
            <button
              key={g.id}
              className={`gamecard ${locked ? 'locked' : ''}`}
              onClick={() => {
                if (locked) { showToast(reason, true); return; }
                sound.play('game_start'); setOpen(g.id);
              }}
            >
              <img className="art" src={iconURL(ART[g.id] || 'star', '#35c79c', '#f2a93b')} alt="" />
              <div className="gn">{g.name}</div>
              <div className="gb">{locked ? reason : g.blurb}</div>
              <div className="gc">cap {g.cap}⭐</div>
            </button>
          );
        })}
      </div>

      <div className="card mt12">
        <div className="card-title"><Pxi k="warning" size={18} /> Aturan hadiah</div>
        <p className="sub">
          Lari Berkah dan Dungeon terkunci saat fase Telur. Skor dikonversi server: Lari memakai 25 skor = 1 poin,
          game lain dibatasi cap masing-masing dan cap total 150 poin per hari.
        </p>
      </div>

      {open && <GameHost game={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function GameHost({ game, onClose }: { game: string; onClose: () => void }) {
  const { state, act, showToast, setGameOpen } = useApp();
  const def = GAME_BY_ID.get(game as any)!;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState('');
  const [starting, setStarting] = useState(true);
  const [progress, setProgress] = useState(0);
  const tokenRef = useRef('');
  const startAt = useRef(Date.now());
  const ended = useRef(false);
  const loopRef = useRef<number>(0);
  const apiRef = useRef<GApi | null>(null);

  const finish = async (score: number) => {
    if (ended.current) return;
    ended.current = true;
    const durationMs = Date.now() - startAt.current;
    const r = await act('claimgamereward', { game, token: tokenRef.current, score, durationMs });
    if (r.ok) {
      setResult({ award: r.award, score, reason: r.reason });
      sound.play(r.award > 0 ? 'win' : 'game_end');
    } else {
      setResult({ award: 0, score, error: r.error });
    }
  };

  useEffect(() => {
    setGameOpen?.(true);
    let cancelled = false;
    let raf = 0;
    let detach = () => {};

    (async () => {
      const sess = await act('startgamesession', { game });
      if (cancelled) return;
      if (!sess.ok) { setErr(sess.error); setStarting(false); return; }
      tokenRef.current = sess.token;
      startAt.current = Date.now();
      setStarting(false);

      const canvas = canvasRef.current!;
      const g = makeGame(game as any);
      const ctx = canvas.getContext('2d')!;
      let W = 360, H = 640;

      const fit = () => {
        const el = wrapRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        W = Math.max(280, r.width);
        H = Math.max(320, r.height);
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
        canvas.style.width = `${W}px`;
        canvas.style.height = `${H}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
      };
      fit();
      window.addEventListener('resize', fit);

      const api: GApi = {
        ctx, W, H, score: 0, finished: false,
        add(n: number) { api.score = Math.max(0, api.score + n); },
        snd: (k: string) => sound.play(k),
        end: () => { finish(api.score); },
        color: state.pet?.character?.color || '#35c79c',
        charName: state.pet?.name || 'Pet',
        char: state.pet?.character,
        phase: state.pet?.phase || 'Remaja',
      };
      // keep dimensions live
      Object.defineProperty(api, 'W', { get: () => W });
      Object.defineProperty(api, 'H', { get: () => H });

      apiRef.current = api;
      g.start(api);
      if ((import.meta as any).env?.DEV) (window as any).__game = { api, g };
      let last = performance.now();
      let lastSec = -1;
      const tick = (t: number) => {
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (!ended.current) {
          try { g.update(dt, api); } catch (e) { console.warn(e); }
        }
        try { g.draw(api); } catch (e) { console.warn(e); }
        const sec = Math.round((Date.now() - startAt.current) / 1000);
        if (sec !== lastSec) { lastSec = sec; setProgress(sec); }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      loopRef.current = raf;

      const pos = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const down = (e: PointerEvent) => { const p = pos(e); g.tap?.(p.x, p.y, 'down', api); };
      const move = (e: PointerEvent) => { const p = pos(e); g.tap?.(p.x, p.y, 'move', api); };
      const up = (e: PointerEvent) => { const p = pos(e); g.tap?.(p.x, p.y, 'up', api); };
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      canvas.addEventListener('pointerup', up);
      detach = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', fit);
        canvas.removeEventListener('pointerdown', down);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', up);
      };
    })();

    return () => {
      cancelled = true;
      detach();
      cancelAnimationFrame(loopRef.current);
      setGameOpen?.(false);
    };
  }, [game]);

  return (
    <div className="gamehost">
      <div className="gh-top">
        <button className="tb-btn" onClick={() => { if (!result) { showToast('Permainan dihentikan.'); } onClose(); }}>
          <Pxi k="back" size={18} color="#eef7f1" />
        </button>
        <div className="grow">{def.name}</div>
        <span className="pill">{progress}s · min {def.minSeconds}s</span>
      </div>
      <div ref={wrapRef} style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        <canvas ref={canvasRef} />
      </div>
      <div className="gh-foot">
        <button className="btn dark block" onClick={() => finish(apiRef.current?.score ?? 0)}>
          Selesai &amp; klaim
        </button>
      </div>

      {starting && (
        <div className="gameover">
          <div className="gobox">
            <div className="spin" />
            <p>Menyiapkan sesi…</p>
          </div>
        </div>
      )}

      {err && (
        <div className="gameover">
          <div className="gobox">
            <h3>Belum bisa dimainkan</h3>
            <p className="sub">{err}</p>
            <button className="btn block mt12" onClick={onClose}>Tutup</button>
          </div>
        </div>
      )}

      {result && (
        <div className="gameover">
          <div className="gobox">
            <div style={{ fontSize: 44 }}>{result.award > 0 ? '🌟' : '🙂'}</div>
            <h3>{result.error ? 'Hadiah belum bisa diklaim' : result.award > 0 ? `+${result.award} Poin Berkah` : 'Belum dapat poin'}</h3>
            <p className="sub">Skor {result.score}{result.reason ? ` · ${result.reason}` : ''}</p>
            {result.error && <p className="sub" style={{ color: 'var(--berry)' }}>{result.error}</p>}
            <div className="modal-actions">
              <button className="btn dark" onClick={onClose}>Tutup</button>
              <button className="btn" onClick={() => { setResult(null); onClose(); }}>Ke daftar game</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
