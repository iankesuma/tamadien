import React, { useEffect, useMemo, useState } from 'react';
import { CITIES, DOA, HIJAIYAH, JUZ_AMMA, ASMAUL_HUSNA, SHOLAT_STEPS, WUDU_STEPS } from '../../../shared/src/learning';
import { cityByName, nearestCity, prayerTimes } from '../../../shared/src/rules';
import { useApp, Pxi, Empty } from '../ui';

const SUBS = [
  { id: 'panduan', label: 'Panduan' },
  { id: 'jadwal', label: 'Jadwal' },
  { id: 'juzamma', label: 'Juz Amma' },
  { id: 'doa', label: 'Doa' },
  { id: 'asma', label: 'Asmaul Husna' },
];

export default function Belajar() {
  const { learnSub, setLearnSub, state, act, showToast, openParent } = useApp();
  const sub = learnSub || 'panduan';

  return (
    <div className="page">
      <div className="between">
        <h2 style={{ fontSize: 24 }}>Belajar</h2>
        <span className="pill">{state.memorization.surahHafal}/37 · {state.memorization.asmaHafal}/99</span>
      </div>
      <div className="subtabs">
        {SUBS.map((s) => (
          <button key={s.id} className={sub === s.id ? 'active' : ''} onClick={() => setLearnSub(s.id)}>{s.label}</button>
        ))}
      </div>

      {sub === 'panduan' && <Panduan />}
      {sub === 'jadwal' && <Jadwal />}
      {sub === 'juzamma' && <Memorize kind="surah" />}
      {sub === 'doa' && <DoaTab />}
      {sub === 'asma' && <Memorize kind="asma" />}
    </div>
  );
}

function Panduan() {
  const [which, setWhich] = useState<'wudu' | 'sholat'>('wudu');
  const steps = which === 'wudu' ? WUDU_STEPS : SHOLAT_STEPS;
  return (
    <>
      <div className="filters">
        <button className={`f ${which === 'wudu' ? 'active' : ''}`} onClick={() => setWhich('wudu')}>Wudu ({WUDU_STEPS.length} langkah)</button>
        <button className={`f ${which === 'sholat' ? 'active' : ''}`} onClick={() => setWhich('sholat')}>Sholat ({SHOLAT_STEPS.length} langkah)</button>
      </div>
      <div className="card">
        {steps.map((s, i) => (
          <div className="step-row" key={s.title}>
            <div className="step-num">{i + 1}</div>
            <div>
              <h5>{s.title}</h5>
              <p>{s.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-title">Latihan huruf hijaiyah</div>
        <div className="row wrap">
          {HIJAIYAH.map((h) => (
            <span key={h.latin} className="pill" style={{ fontSize: 13 }}>
              <span style={{ fontSize: 17 }}>{h.ar}</span> {h.latin}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

function Jadwal() {
  const { state, act, showToast } = useApp();
  const [now, setNow] = useState(Date.now());
  const [locBusy, setLocBusy] = useState(false);
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(iv);
  }, []);
  const city = cityByName(state.settings.city || 'Jakarta');
  const t = prayerTimes(city, new Date(now));

  const setCity = async (name: string) => {
    const r = await act('setprefs', { city: name });
    if (r.ok) showToast(`Kota jadwal: ${name}`);
  };

  const useDevice = () => {
    if (!navigator.geolocation) return showToast('Perangkat tidak mendukung lokasi.', true);
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const c = nearestCity(pos.coords.latitude, pos.coords.longitude);
        setLocBusy(false);
        await setCity(c.name);
      },
      () => { setLocBusy(false); showToast('Lokasi tidak terbaca, memakai Jakarta.', true); },
      { timeout: 8000, maximumAge: 600000 },
    );
  };

  const rows = [
    ['imsak', 'Imsak'], ['subuh', 'Subuh'], ['terbit', 'Terbit'], ['dzuhur', 'Dzuhur'],
    ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya'],
  ] as const;

  return (
    <>
      <div className="card">
        <div className="between">
          <div>
            <div className="card-title" style={{ marginBottom: 2 }}><Pxi k="mosque" size={18} /> {city.name} · {city.zone}</div>
            <p className="sub">Kemenag RI · Subuh 20°, Isya 18°, Ashar Syafi'i, ihtiyath +2 menit</p>
          </div>
        </div>
        <div className="row mt8">
          <select
            value={city.name}
            onChange={(e) => setCity(e.target.value)}
            style={{ flex: 1, background: 'var(--surface2)', color: 'var(--text)', border: '2px solid var(--border)', borderRadius: 10, padding: '10px', fontWeight: 700 }}
          >
            {['WIB', 'WITA', 'WIT'].map((z) => (
              <optgroup key={z} label={z}>
                {CITIES.filter((c) => c.zone === z).map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </optgroup>
            ))}
          </select>
          <button className="btn dark sm" onClick={useDevice} disabled={locBusy}>
            {locBusy ? '…' : 'Lokasi saya'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="prayer-list">
          {rows.map(([k, label]) => (
            <div key={k} className={`prayer-row ${t.next?.key === k ? 'next' : ''}`}>
              <b>{label}</b>
              <span className="t">{(t as any)[k]}</span>
            </div>
          ))}
        </div>
        <p className="sub mt8">Jadwal ini perkiraan astronomis — ikuti jadwal masjid setempat.</p>
      </div>

      <div className="card">
        <div className="card-title">Sholat berikutnya</div>
        <p style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800 }}>
          {t.next?.label} {t.next?.time} · {t.next?.inMinutes} menit lagi
        </p>
        <p className="sub">Hitungan dihitung di perangkat, tanpa internet.</p>
      </div>
    </>
  );
}

function Memorize({ kind }: { kind: 'surah' | 'asma' }) {
  const { state, act, showToast, openParent } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'semua' | 'belum' | 'sedang' | 'hafal'>('semua');
  const rows = kind === 'surah'
    ? JUZ_AMMA.map((s) => ({ ref: String(s.no), main: `${s.no}. ${s.name}`, sub: `${s.arti} · ${s.ayahs} ayat`, ar: s.ar }))
    : ASMAUL_HUSNA.map((a) => ({ ref: String(a.no), main: `${a.no}. ${a.latin}`, sub: a.arti, ar: a.ar }));
  const mem = kind === 'surah' ? state.memorization.surahRows : state.memorization.asmaRows;
  const statusOf = (ref: string) => mem.find((m: any) => m.ref === ref)?.status || 'belum';

  const list = rows.filter((r) => {
    if (filter !== 'semua' && statusOf(r.ref) !== filter) return false;
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return r.main.toLowerCase().includes(s) || r.sub.toLowerCase().includes(s);
  });
  const hafal = mem.filter((m: any) => m.status === 'hafal').length;

  const mark = async (ref: string, status: string) => {
    const r = await act('markprogress', { kind, ref, status });
    if (r.ok) { showToast(status === 'hafal' ? 'Alhamdulillah, ditandai hafal.' : 'Progres disimpan.'); }
    else if ((r.error || '').includes('Ayah/Bunda')) {
      showToast(r.error, true);
      openParent();
    }
  };

  return (
    <>
      <div className="between">
        <span className="sub">{kind === 'surah' ? 'Juz Amma' : 'Asmaul Husna'} · {hafal}/{rows.length} hafal</span>
        <span className="pill">Hafal wajib verifikasi</span>
      </div>
      <div className="searchbar">
        <Pxi k="search" size={18} />
        <input placeholder={kind === 'surah' ? 'Cari surah…' : 'Cari nama atau arti…'} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="filters">
        {(['semua', 'belum', 'sedang', 'hafal'] as const).map((f) => (
          <button key={f} className={`f ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
      {!list.length && <Empty text="Tidak ada hasil." icon="search" />}
      <div className="card">
        {list.map((r) => {
          const st = statusOf(r.ref);
          return (
            <div className="mem-row" key={r.ref}>
              <div className="no">{r.ref}</div>
              <div className="nm">
                {r.main}
                <small>{r.sub}</small>
              </div>
              <div className="statusctl">
                {(['belum', 'sedang', 'hafal'] as const).map((s) => (
                  <button key={s} className={`${st === s ? 'on' : ''} ${s}`} onClick={() => mark(r.ref, s)}>
                    {s === 'belum' ? 'Belum' : s === 'sedang' ? 'Sedang' : 'Hafal'}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function DoaTab() {
  const [q, setQ] = useState('');
  const list = DOA.filter((d) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return d.title.toLowerCase().includes(s) || d.arti.toLowerCase().includes(s) || d.latin.toLowerCase().includes(s);
  });
  return (
    <>
      <div className="searchbar">
        <Pxi k="search" size={18} />
        <input placeholder="Cari doa…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <p className="sub">{DOA.length} doa harian · teks Arab, latin, dan arti</p>
      {list.map((d) => (
        <div className="doa-card" key={d.key}>
          <div className="dt">{d.title}</div>
          <div className="ar">{d.ar}</div>
          <div className="lt">{d.latin}</div>
          <div className="at">{d.arti}</div>
        </div>
      ))}
      {!list.length && <Empty text="Doa tidak ditemukan." icon="search" />}
    </>
  );
}
