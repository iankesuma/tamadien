import React, { useMemo, useState } from 'react';
import { sound } from '../sound';
import { useApp, Pxi, Empty } from '../ui';

const CATS = [
  { id: 'ibadah', label: 'Ibadah', note: 'wajib verifikasi orang tua' },
  { id: 'sekolah', label: 'Sekolah', note: 'poin langsung cair' },
  { id: 'rumah', label: 'Rumah', note: 'poin langsung cair' },
];

export default function Tasks() {
  const { state, act, showToast, soundOn } = useApp();
  const [filter, setFilter] = useState<'semua' | 'ibadah' | 'sekolah' | 'rumah'>('semua');
  const [busyId, setBusyId] = useState<string | null>(null);

  const tasks = state.tasks;
  const counts = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter((t: any) => t.status === 'pending').length,
    open: tasks.filter((t: any) => t.status === 'open').length,
  }), [tasks]);

  const complete = async (t: any) => {
    setBusyId(t.id);
    const r = await act('completetask', { taskId: t.id });
    setBusyId(null);
    if (r.ok) {
      if (r.pending) showToast('Dikirim — menunggu verifikasi Ayah/Bunda.');
      else {
        showToast(`Alhamdulillah! +${r.points} Poin Berkah`);
        sound.play('complete');
      }
    }
  };

  const showVerifyNote = state.settings.verifySchool || state.settings.verifyHome;

  return (
    <div className="page">
      <div className="between" style={{ marginBottom: 4 }}>
        <h2 style={{ fontSize: 24 }}>Tugas Hari Ini</h2>
        <span className="pill">{counts.pending} menunggu</span>
      </div>
      <p className="sub">
        {counts.total} tugas berulang harian · {counts.pending} menunggu verifikasi · {counts.open} terbuka
      </p>

      <div className="filters mt8">
        {(['semua', 'ibadah', 'sekolah', 'rumah'] as const).map((f) => (
          <button key={f} className={`f ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'semua' ? 'Semua' : f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {CATS.filter((c) => filter === 'semua' || c.id === filter).map((cat) => {
        const list = tasks.filter((t: any) => t.category === cat.id);
        if (!list.length) return null;
        const needVerify = cat.id === 'ibadah' || (cat.id === 'sekolah' && state.settings.verifySchool) || (cat.id === 'rumah' && state.settings.verifyHome);
        return (
          <div className="task-group" key={cat.id}>
            <h4>{cat.label} — {needVerify ? 'wajib verifikasi orang tua' : cat.note}</h4>
            {list.map((t: any) => (
              <div className={`task-row ${t.category} ${t.status === 'pending' ? 'pending' : ''}`} key={t.id}>
                <div className="grow">
                  <div className="t-title">{t.title}</div>
                  <div className="t-meta">
                    <span className={`pill ${t.category}`}>{cat.label}</span>
                    <span>⭐ <b>{t.points}</b></span>

                  </div>
                </div>
                {t.status === 'open' && (
                  <button className="task-state" disabled={busyId === t.id} onClick={() => complete(t)}>
                    {busyId === t.id ? '…' : 'Selesai'}
                  </button>
                )}
                {t.status === 'pending' && <span className="task-state wait">Menunggu verifikasi</span>}
                {t.status === 'done' && <span className="task-state done">Poin cair</span>}
              </div>
            ))}
          </div>
        );
      })}

      {!tasks.length && <Empty text="Belum ada tugas. Orang tua bisa menambah dari Mode Orang Tua." icon="tasks" />}

      <div className="card mt12">
        <div className="card-title"><Pxi k="verify" size={18} /> Cara kerja poin</div>
        <p className="sub">
          Ibadah selalu menunggu persetujuan Ayah/Bunda. Sekolah dan Rumah langsung cair, kecuali orang tua
          menyalakan saklar wajib verifikasi. Tugas yang disetujui juga menambah senang +3.
        </p>
        {showVerifyNote && <p className="sub mt8">Saklar verifikasi aktif: {state.settings.verifySchool ? 'Sekolah ' : ''}{state.settings.verifyHome ? 'Rumah' : ''}</p>}
      </div>
    </div>
  );
}
