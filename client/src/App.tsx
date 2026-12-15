import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call } from './api';
import { sound } from './sound';
import { Ctx, Modal, Pxi } from './ui';
import ErrorBoundary from './ErrorBoundary';
import Splash from './screens/Splash';
import Onboarding from './screens/Onboarding';
import Home from './screens/Home';
import Tasks from './screens/Tasks';
import Characters from './screens/Characters';
import MainTab from './screens/Main';
import Belajar from './screens/Belajar';
import Garden from './screens/Garden';
import Shop from './screens/Shop';
import ParentGate from './screens/ParentGate';
import ParentScreen from './screens/ParentScreen';

type Tab = 'home' | 'tasks' | 'chars' | 'main' | 'learn' | 'garden' | 'shop';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Beranda', icon: 'home' },
  { id: 'tasks', label: 'Tugas', icon: 'tasks' },
  { id: 'chars', label: 'Karakter', icon: 'char' },
  { id: 'main', label: 'Main', icon: 'play' },
  { id: 'learn', label: 'Belajar', icon: 'learn' },
  { id: 'garden', label: 'Kebun', icon: 'garden' },
  { id: 'shop', label: 'Toko', icon: 'shop' },
];

export default function App() {
  const [state, setState] = useState<any>(null);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState('');
  const [tab, setTab] = useState<Tab>('home');
  const [learnSub, setLearnSub] = useState<string>('panduan');
  const [parentMode, setParentMode] = useState<null | 'gate' | 'screen'>(null);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const [confirmBox, setConfirmBox] = useState<{ msg: string; yes: string; onYes: () => void } | null>(null);
  const [celebrate, setCelebrate] = useState<any>(null);
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('td_splash_done'));
  const [soundOn, setSoundOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [slowBusy, setSlowBusy] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const gameOpenRef = useRef(false);
  const pendingCeleb = useRef<any>(null);
  const toastTimer = useRef<any>(null);
  const prevLevel = useRef<number>(0);

  useEffect(() => { gameOpenRef.current = gameOpen; }, [gameOpen]);

  const showToast = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
    if (!err) sound.play('tap'); else sound.play('error');
  }, []);

  const applyState = useCallback((st: any) => {
    if (!st) return;
    setState(st);
    if (st.settings) sound.setVolumes(st.settings.volBgm ?? 0.5, st.settings.volSfx ?? 0.9);
    if (st.pet) {
      if (prevLevel.current && st.pet.level > prevLevel.current) {
        sound.play('levelup');
        const c = { kind: 'level', level: st.pet.level, phase: st.pet.phase };
        if (gameOpenRef.current) pendingCeleb.current = c; else setCelebrate(c);
      }
      prevLevel.current = st.pet.level;
    }
    if (st.newBadges?.length) {
      const b = st.newBadges[0];
      const c = { kind: 'badge', badge: b, rest: st.newBadges.length - 1, keys: st.newBadges.map((x: any) => x.key) };
      if (gameOpenRef.current) pendingCeleb.current = c; else setCelebrate(c);
    }
  }, []);

  // Tombol back Android: tutup modal -> keluar dari layar orang tua -> kembali ke Beranda -> keluar app.
  useEffect(() => {
    let remove: (() => void) | undefined;
    (async () => {
      try {
        const { Capacitor } = await import('@capacitor/core');
        if (!Capacitor.isNativePlatform()) return;
        const { App: CapApp } = await import('@capacitor/app');
        const handle = await CapApp.addListener('backButton', () => {
          if (document.querySelector('.overlay')) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            return;
          }
          if (parentMode) { setParentMode(null); return; }
          if (tab !== 'home') { setTab('home'); return; }
          CapApp.exitApp();
        });
        remove = () => { handle.remove(); };
      } catch { /* web: tanpa plugin */ }
    })();
    return () => remove?.();
  }, [tab, parentMode]);

  const refresh = useCallback(async () => {
    const r = await call('getstate');
    if (r.ok) applyState(r.state);
    else showToast(r.error || 'Gagal memuat data.', true);
    return r;
  }, [applyState, showToast]);

  useEffect(() => {
    (async () => {
      try {
        await refresh();
      } catch (e: any) {
        console.error('boot failed', e);
        setBootError(String(e?.message || e));
      } finally {
        setBooting(false);
      }
    })();
  }, [refresh]);

  // first gesture starts audio (browser autoplay policy)
  useEffect(() => {
    const kick = () => {
      sound.ensure();
      sound.setVolumes(state?.settings?.volBgm ?? 0.5, state?.settings?.volSfx ?? 0.9);
      if (!splash) sound.startMusic(tab === 'main' ? 'game' : 'home');
      window.removeEventListener('pointerdown', kick);
    };
    window.addEventListener('pointerdown', kick, { once: true });
    return () => window.removeEventListener('pointerdown', kick);
  }, [splash, tab, state?.settings?.volBgm, state?.settings?.volSfx]);

  useEffect(() => {
    if (splash) return;
    sound.startMusic(tab === 'main' ? 'game' : 'home');
  }, [tab, splash]);

  useEffect(() => {
    if (!gameOpen && pendingCeleb.current) {
      setCelebrate(pendingCeleb.current);
      pendingCeleb.current = null;
    }
  }, [gameOpen]);

  const act = useCallback(async (action: string, payload: Record<string, any> = {}) => {
    setBusy(true);
    const slowTimer = setTimeout(() => setSlowBusy(true), 320);
    try {
      const r = await call(action, payload);
      if (!r.ok) {
        showToast(r.error || 'Terjadi kesalahan.', true);
      } else if (r.state) {
        applyState(r.state);
      }
      return r;
    } finally {
      clearTimeout(slowTimer);
      setBusy(false);
      setSlowBusy(false);
    }
  }, [applyState, showToast]);

  const confirm = useCallback((msg: string, onYes: () => void, yes = 'Ya, lanjut') => {
    setConfirmBox({ msg, onYes, yes });
  }, []);

  const go = useCallback((t: Tab, sub?: string) => {
    setTab(t);
    if (sub) setLearnSub(sub);
    window.scrollTo({ top: 0, behavior: 'auto' });
    sound.play('nav');
  }, []);

  const pending = state?.counts?.pending || 0;
  const gardenReady = state?.counts?.gardenReady || 0;

  const ctx = useMemo(() => ({ state, act, refresh, go, tab, learnSub, setLearnSub, confirm, showToast, busy, soundOn, setSoundOn, openParent: () => setParentMode('gate'), setGameOpen }), [state, act, refresh, go, tab, learnSub, confirm, showToast, busy, soundOn]);

  if (splash) return <Splash onDone={() => { sessionStorage.setItem('td_splash_done', '1'); setSplash(false); }} />;
  if (booting) return <div className="page"><div className="spin" /></div>;
  if (bootError) {
    return (
      <div className="page">
        <div className="card mt16">
          <h2>Gagal memuat</h2>
          <p className="sub">{bootError}</p>
          <p className="sub mt8">Coba muat ulang. Jika tetap gagal, data lokal mungkin rusak dan perlu direset.</p>
          <div className="row mt12">
            <button className="btn" onClick={() => location.reload()}>Muat ulang</button>
            <button
              className="btn berry"
              onClick={async () => {
                try {
                  const mod = await import('./local');
                  await (mod as any).resetLocalData?.();
                } catch { /* ignore */ }
                localStorage.removeItem('tamadien_db_v1');
                indexedDB.deleteDatabase('tamadien');
                location.reload();
              }}
            >
              Reset data lokal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (parentMode === 'gate') {
    return (
      <Ctx.Provider value={ctx}>
        <ParentGate
          onBack={() => setParentMode(null)}
          onOpen={() => { setParentMode('screen'); refresh(); }}
        />
      </Ctx.Provider>
    );
  }
  if (parentMode === 'screen') {
    return (
      <Ctx.Provider value={ctx}>
        <ParentScreen
          onExit={async () => {
            await call('endparentsession');
            setParentMode(null);
            await refresh();
            setTab('home');
          }}
        />
      </Ctx.Provider>
    );
  }

  if (!state?.pet) {
    return (
      <Ctx.Provider value={ctx}>
        <Onboarding onDone={refresh} />
      </Ctx.Provider>
    );
  }

  return (
    <Ctx.Provider value={ctx}>
      <div className="app">
        {slowBusy && <div className="busybar" />}
        <div className="topbar">
          <div className="tb-pill"><span className="star">⭐</span> {state.pet.points} Poin Berkah</div>
          <button
            className="tb-btn"
            aria-label={soundOn ? 'Matikan suara' : 'Nyalakan suara'}
            onClick={() => { const m = sound.toggleMute(); setSoundOn(!m); sound.play('toggle'); }}
          >
            <Pxi k={soundOn ? 'sound' : 'warning'} size={20} color={soundOn ? '#35c79c' : '#9db8ac'} />
          </button>
          <button className="tb-parent" onClick={() => { sound.play('unlock'); setParentMode('gate'); }}>
            <Pxi k="lock" size={14} color="#06301f" second="#06301f" /> Mode Orang Tua
          </button>
        </div>

        {pending > 0 && (
          <button className="pending-strip" style={{ width: 'calc(100% - 24px)' }} onClick={() => setParentMode('gate')}>
            <Pxi k="bell" size={20} color="#ffd89a" second="#f2a93b" />
            <span>{pending} menunggu verifikasi Ayah/Bunda</span>
          </button>
        )}

        <ErrorBoundary key={tab}>
          {tab === 'home' && <Home />}
          {tab === 'tasks' && <Tasks />}
          {tab === 'chars' && <Characters />}
          {tab === 'main' && <MainTab />}
          {tab === 'learn' && <Belajar />}
          {tab === 'garden' && <Garden />}
          {tab === 'shop' && <Shop />}
        </ErrorBoundary>

        <nav className="nav">
          {TABS.map((t) => (
            <button key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => go(t.id)}>
              <Pxi k={t.icon} size={22} color={tab === t.id ? '#35c79c' : '#9db8ac'} />
              <span>{t.label}</span>
              {t.id === 'tasks' && pending > 0 && <i className="nav-badge">{pending}</i>}
              {t.id === 'garden' && gardenReady > 0 && <i className="nav-badge amber">{gardenReady}</i>}
            </button>
          ))}
        </nav>

        {toast && <div className={`toast ${toast.err ? 'err' : ''}`}>{toast.msg}</div>}

        {confirmBox && (
          <Modal
            title="Konfirmasi"
            onClose={() => setConfirmBox(null)}
            actions={
              <>
                <button className="btn dark" onClick={() => setConfirmBox(null)}>Batal</button>
                <button className="btn berry" onClick={() => { const f = confirmBox.onYes; setConfirmBox(null); f(); }}>{confirmBox.yes}</button>
              </>
            }
          >
            <p>{confirmBox.msg}</p>
          </Modal>
        )}

        {celebrate && celebrate.kind === 'level' && (
          <Modal
            title="Naik level!"
            onClose={() => setCelebrate(null)}
            actions={<button className="btn block" onClick={() => { setCelebrate(null); sound.play('success'); }}>Alhamdulillah</button>}
          >
            <div className="celebrate">
              <div className="big">✨</div>
              <p><b>Level {celebrate.level}</b> tercapai — fase <b>{celebrate.phase}</b>.</p>
              <p className="sub mt8">Terus rawat {state.pet.name} dengan amal terbaik ya.</p>
            </div>
          </Modal>
        )}

        {celebrate && celebrate.kind === 'badge' && (
          <Modal
            title="Lencana baru!"
            onClose={() => {
              act('setprefs', { badgesSeen: celebrate.keys });
              setCelebrate(null);
            }}
            actions={
              <button
                className="btn block"
                onClick={() => {
                  act('setprefs', { badgesSeen: celebrate.keys });
                  setCelebrate(null);
                  sound.play('badge');
                }}
              >
                Masya Allah{celebrate.rest > 0 ? ` (+${celebrate.rest} lagi)` : ''}
              </button>
            }
          >
            <div className="celebrate">
              <div className="big">🏅</div>
              <h3>{celebrate.badge.name}</h3>
              <p className="sub">{celebrate.badge.desc}</p>
            </div>
          </Modal>
        )}
      </div>
    </Ctx.Provider>
  );
}
