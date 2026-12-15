import React, { useEffect, useMemo, useState } from 'react';
import { STARTERS, CHAR_BY_ID } from '../../../shared/src/characters';
import { TASK_SUGGESTIONS } from '../../../shared/src/catalog';
import { spriteURL } from '../pixel';
import { useApp, Pxi, Modal, Section, Toggle, fmtDate, fmtTime } from '../ui';
import { WeeklyReport, PlayRules, HolidayCard, BackupCard } from './ParentExtra';

type Tab = 'verify' | 'progress' | 'manage';

export default function ParentScreen({ onExit }: { onExit: () => void }) {
  const { state, act, showToast, refresh, confirm } = useApp();
  const [tab, setTab] = useState<Tab>('verify');
  const [dash, setDash] = useState<any>(null);
  const [hist, setHist] = useState<any[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const d = await act('getparentdashboard');
    if (d.ok) setDash(d.dashboard);
    else showToast(d.error || 'Sesi orang tua berakhir. Masuk PIN lagi.', true);
    const h = await act('getverificationhistory');
    if (h.ok) setHist(h.history);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const pending = state.tasks.filter((t: any) => t.status === 'pending');

  const decide = async (taskId: string, approve: boolean) => {
    setBusyId(taskId);
    const r = await act(approve ? 'approvetask' : 'rejecttask', { taskId });
    setBusyId(null);
    if (r.ok) { showToast(approve ? 'Disetujui, poin cair.' : 'Ditolak, tugas kembali terbuka.'); load(); }
  };

  return (
    <div className="page">
      <div className="between">
        <div>
          <h2 style={{ fontSize: 22 }}>Mode Orang Tua</h2>
          <p className="sub">Sesi 15 menit · {state.profiles.length} profil anak</p>
        </div>
        <button className="btn dark sm" onClick={onExit}>Keluar</button>
      </div>

      <div className="tabs3 mt12">
        <button className={tab === 'verify' ? 'active' : ''} onClick={() => setTab('verify')}>Verifikasi {pending.length ? `(${pending.length})` : ''}</button>
        <button className={tab === 'progress' ? 'active' : ''} onClick={() => setTab('progress')}>Progres</button>
        <button className={tab === 'manage' ? 'active' : ''} onClick={() => setTab('manage')}>Kelola</button>
      </div>

      {tab === 'verify' && (
        <>
          <Section title="Antrean Verifikasi" right={<span className="sub">{pending.length} menunggu</span>}>
            {!pending.length && <div className="card"><p className="sub">Tidak ada tugas menunggu. Alhamdulillah.</p></div>}
            {pending.map((t: any) => (
              <div className="pq-row" key={t.id}>
                <div className="between">
                  <div className="grow">
                    <div style={{ fontWeight: 900, fontSize: 13.5 }}>{t.title}</div>
                    <div className="sub">{t.category} · ⭐ {t.points} · oleh {state.profiles.find((p: any) => p.id === t.profile_id)?.child_name || 'anak'}</div>
                  </div>
                  <span className="pill amber">menunggu</span>
                </div>
                <div className="row mt8">
                  <button className="btn sm" style={{ flex: 1 }} disabled={busyId === t.id} onClick={() => decide(t.id, true)}>Setujui +{t.points}</button>
                  <button className="btn sm berry" style={{ flex: 1 }} disabled={busyId === t.id} onClick={() => decide(t.id, false)}>Tolak</button>
                </div>
              </div>
            ))}
          </Section>

          <Section title="Riwayat Verifikasi" right={<button className="btn sm dark" onClick={load}>Muat ulang</button>}>
            <div className="card">
              {!hist?.length && <p className="sub">Belum ada keputusan.</p>}
              {hist?.map((v: any) => (
                <div className="hist-row" key={v.id}>
                  <span className="ellipsis">
                    {v.approved ? '✅' : '❌'} {v.task_title} <span className="sub">· {v.child}</span>
                  </span>
                  <b>{v.approved ? `+${v.points}` : '0'} · {fmtDate(v.at)} {fmtTime(v.at)}</b>
                </div>
              ))}
            </div>
          </Section>
        </>
      )}

      {tab === 'progress' && (
        <>
          <Section title="Dashboard Progres" right={<button className="btn sm dark" onClick={load}>Muat ulang</button>}>
            {!dash && <div className="spin" />}
            {dash?.profiles.map((p: any) => {
              const max = Math.max(1, ...p.perDay);
              return (
                <div className="dash-card" key={p.id}>
                  <div className="row">
                    <img src={spriteURL(p.character, { phase: p.phase }, 80)} alt="" style={{ width: 44, height: 44, imageRendering: 'pixelated' }} />
                    <div className="grow">
                      <div style={{ fontWeight: 900 }}>{p.child_name} · {p.name}</div>
                      <div className="sub">Lv {p.level} · {p.phase} · ⭐ {p.points} · streak {p.streak} hari</div>
                    </div>
                    <span className="pill">{p.badges}/23</span>
                  </div>
                  <div className="spark">
                    {p.perDay.map((v: number, i: number) => (
                      <i key={i} style={{ height: `${Math.max(6, (v / max) * 100)}%` }} title={`${p.days[i]}: ${v} poin`} />
                    ))}
                  </div>
                  <div className="row between mt8">
                    <span className="sub">Poin 7 hari</span>
                    <span className="sub">Tugas ✓ {p.tasksDone} · antre {p.pending}</span>
                  </div>
                  <div className="row between mt8">
                    <span className="sub">Hafalan {p.surahHafal}/37 surah · {p.asmaHafal}/99 asma</span>
                  </div>
                  {p.lastActivity && (
                    <p className="sub mt8">Terakhir: {p.lastActivity.text} · {fmtDate(p.lastActivity.at)} {fmtTime(p.lastActivity.at)}</p>
                  )}
                </div>
              );
            })}
          </Section>
          <WeeklyReport dash={dash} />
          <div className="card">
            <div className="card-title">Catatan</div>
            <p className="sub">Poin 7 hari dihitung dari aktivitas positif (tugas, quest, panen, mini-game). Pembelian tidak mengurangi angka ini.</p>
          </div>
        </>
      )}

      {tab === 'manage' && <Manage />}
    </div>
  );
}

function Manage() {
  const { state, act, showToast, confirm, refresh } = useApp();
  const [sug, setSug] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ibadah');
  const [points, setPoints] = useState(10);
  const [addOpen, setAddOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [changePin, setChangePin] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [childName, setChildName] = useState('');
  const [petName, setPetName] = useState('');
  const [starter, setStarter] = useState('b1');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const suggestions = useMemo(
    () => TASK_SUGGESTIONS.filter((s) => !sug.trim() || s.title.toLowerCase().includes(sug.toLowerCase())).slice(0, 40),
    [sug],
  );

  if (!state) return null;

  return (
    <>
      <Section title="Saklar Verifikasi" right={<span className="sub">Ibadah selalu wajib</span>}>
        <div className="card">
          <div className="between" style={{ padding: '6px 0' }}>
            <div>
              <div style={{ fontWeight: 900 }}>Sekolah wajib verifikasi</div>
              <div className="sub">Poin sekolah cair setelah disetujui</div>
            </div>
            <Toggle
              on={state.settings.verifySchool}
              onClick={async () => {
                const r = await act('setverifysettings', { school: !state.settings.verifySchool, home: state.settings.verifyHome });
                if (r.ok) showToast('Pengaturan disimpan');
              }}
            />
          </div>
          <div className="between" style={{ padding: '6px 0', borderTop: '1px dashed rgba(255,255,255,0.08)' }}>
            <div>
              <div style={{ fontWeight: 900 }}>Rumah wajib verifikasi</div>
              <div className="sub">Poin rumah cair setelah disetujui</div>
            </div>
            <Toggle
              on={state.settings.verifyHome}
              onClick={async () => {
                const r = await act('setverifysettings', { school: state.settings.verifySchool, home: !state.settings.verifyHome });
                if (r.ok) showToast('Pengaturan disimpan');
              }}
            />
          </div>
        </div>
      </Section>

      <Section title="Kelola Tugas" right={<button className="btn sm" onClick={() => setAddOpen(true)}>+ Tugas</button>}>
        <div className="card">
          <p className="sub">Hapus hanya tugas yang belum disetujui. Tugas yang sudah cair tetap tercatat.</p>
          {state.tasks.filter((t: any) => t.status !== 'done').slice(0, 40).map((t: any) => (
            <div className="shop-row" key={t.id}>
              <div className="grow">
                <div className="nm">{t.title}</div>
                <div className="ef">{t.category} · {t.points}⭐ · {t.status}</div>
              </div>
              <button
                className="btn sm berry"
                onClick={() =>
                  confirm(`Hapus tugas "${t.title}"?`, async () => {
                    const r = await act('deletetask', { taskId: t.id });
                    if (r.ok) showToast('Tugas dihapus');
                  }, 'Hapus')
                }
              >
                <Pxi k="trash" size={14} color="#3a0b14" />
              </button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Kelola Profil" right={<button className="btn sm" onClick={() => setProfileOpen(true)} disabled={state.profiles.length >= 4}>+ Profil</button>}>
        <div className="card">
          {state.profiles.map((p: any) => (
            <div className="shop-row" key={p.id}>
              <div className="grow">
                <div className="nm">{p.child_name} · {p.name}</div>
                <div className="ef">Lv {p.level} · {p.points}⭐ · {p.phase}</div>
              </div>
              <button
                className="btn sm dark"
                onClick={() => { setRenameId(p.id); setRenameValue(p.child_name); }}
              >
                Ganti nama
              </button>
            </div>
          ))}
          <p className="sub mt8">Maksimal 4 profil. Setiap profil punya pet, poin, tugas, dan progres belajar terpisah.</p>
        </div>
      </Section>

      <Section title="Keamanan">
        <div className="card">
          <div className="between">
            <div>
              <div style={{ fontWeight: 900 }}>PIN orang tua</div>
              <div className="sub">4–6 digit, hash + salt</div>
            </div>
            <button className="btn sm dark" onClick={() => setChangePin(true)}>Ganti PIN</button>
          </div>
          <div className="between mt12" style={{ borderTop: '1px dashed rgba(255,255,255,0.08)', paddingTop: 8 }}>
            <div>
              <div style={{ fontWeight: 900 }}>Biometrik / sidik jari</div>
              <div className="sub">Belum tersedia di build ini — gunakan PIN</div>
            </div>
            <span className="pill">PIN</span>
          </div>
        </div>
      </Section>

      <Section title="Suara">
        <div className="card">
          <label className="sub">Volume musik: {Math.round((state.settings.volBgm ?? 0.5) * 100)}%</label>
          <input
            type="range" min={0} max={1} step={0.05} defaultValue={state.settings.volBgm ?? 0.5}
            style={{ width: '100%' }}
            onChange={(e) => act('setprefs', { volBgm: Number(e.target.value) })}
          />
          <label className="sub">Volume efek: {Math.round((state.settings.volSfx ?? 0.9) * 100)}%</label>
          <input
            type="range" min={0} max={1} step={0.05} defaultValue={state.settings.volSfx ?? 0.9}
            style={{ width: '100%' }}
            onChange={(e) => act('setprefs', { volSfx: Number(e.target.value) })}
          />
        </div>
      </Section>

      <PlayRules reload={refresh} />
      <HolidayCard reload={refresh} />
      <BackupCard />

      <Section title="Zona Reset">
        <div className="card">
          <p className="sub">
            Reset hewan mengosongkan level, fase, XP, dan wardrobe hewan. Poin Berkah, isi rumah, riwayat tugas, dan
            pengaturan orang tua tetap tersimpan.
          </p>
          <button className="btn berry block mt8" onClick={() => setResetOpen(true)}>Reset hewan</button>
          <button
            className="btn dark block mt8"
            onClick={() =>
              confirm(
                'Hapus SEMUA data Tamadien di perangkat ini? Profil, poin, tugas, kebun, dan lencana akan hilang permanen.',
                async () => {
                  const mod = await import('../local');
                  await (mod as any).resetLocalData?.();
                  try { localStorage.removeItem('tamadien_db_v1'); } catch { /* ignore */ }
                  location.reload();
                },
                'Ya, hapus semua',
              )
            }
          >
            Hapus semua data di perangkat
          </button>
        </div>
      </Section>

      <Section title="Tentang & Privasi">
        <div className="card">
          <p className="sub">
            <b>Tamadien 1.0.0</b> — tidak mengumpulkan data pribadi. Nama anak, poin, tugas, dan PIN (hash) hanya
            tersimpan di perangkat ini; tidak ada iklan, analitik, akun daring, atau pembelian.
          </p>
          <p className="sub mt8" style={{ userSelect: 'text' }}>
            Kebijakan privasi: iankesuma.github.io/tamadien/privacy.html
          </p>
          <p className="sub mt8" style={{ userSelect: 'text' }}>
            Kontak pengembang: siliankesuma01@gmail.com
          </p>
        </div>
      </Section>

      {addOpen && (
        <Modal
          title="Tambah tugas"
          onClose={() => setAddOpen(false)}
          actions={
            <>
              <button className="btn dark" onClick={() => setAddOpen(false)}>Batal</button>
              <button
                className="btn"
                onClick={async () => {
                  const r = await act('addtask', { title, category, points });
                  if (r.ok) { setAddOpen(false); setTitle(''); showToast('Tugas ditambahkan'); }
                }}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className="field">
            <label>Nama tugas</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder="Contoh: Membantu menyiram bunga" />
          </div>
          <div className="field">
            <label>Kategori</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="ibadah">Ibadah</option>
              <option value="sekolah">Sekolah</option>
              <option value="rumah">Rumah</option>
            </select>
          </div>
          <div className="field">
            <label>Poin (1–200)</label>
            <input type="number" min={1} max={200} value={points} onChange={(e) => setPoints(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Pilih dari 88 saran ({TASK_SUGGESTIONS.length})</label>
            <div className="searchbar" style={{ margin: 0 }}>
              <Pxi k="search" size={16} />
              <input placeholder="Cari saran…" value={sug} onChange={(e) => setSug(e.target.value)} />
            </div>
            <div style={{ maxHeight: 160, overflow: 'auto', marginTop: 6 }}>
              {suggestions.map((s) => (
                <button
                  key={s.title + s.category}
                  className="shop-row"
                  style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
                  onClick={() => { setTitle(s.title); setCategory(s.category); setPoints(s.points); }}
                >
                  <div className="grow">
                    <div className="nm">{s.title}</div>
                    <div className="ef">{s.category} · {s.points}⭐</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {profileOpen && (
        <Modal
          title="Tambah profil anak"
          onClose={() => setProfileOpen(false)}
          actions={
            <>
              <button className="btn dark" onClick={() => setProfileOpen(false)}>Batal</button>
              <button
                className="btn"
                onClick={async () => {
                  const r = await act('createprofile', { childName, petName: petName || undefined, characterId: starter });
                  if (r.ok) { setProfileOpen(false); setChildName(''); setPetName(''); showToast('Profil ditambahkan'); refresh(); }
                }}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className="field"><label>Nama anak</label><input value={childName} onChange={(e) => setChildName(e.target.value)} /></div>
          <div className="field"><label>Nama hewan</label><input value={petName} onChange={(e) => setPetName(e.target.value)} /></div>
          <div className="field">
            <label>Karakter starter</label>
            <div className="starter-grid">
              {STARTERS.map((c) => (
                <button key={c.id} className={`starter ${starter === c.id ? 'sel' : ''}`} onClick={() => setStarter(c.id)}>
                  <img src={spriteURL(c, { phase: 'Bayi' }, 80)} alt="" />
                  <div className="nm">{c.nama}</div>
                  <div className="an">{c.hewan}</div>
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {changePin && (
        <Modal
          title="Ganti PIN"
          onClose={() => setChangePin(false)}
          actions={
            <>
              <button className="btn dark" onClick={() => setChangePin(false)}>Batal</button>
              <button
                className="btn"
                onClick={async () => {
                  const r = await act('changepin', { oldPin, newPin });
                  if (r.ok) { setChangePin(false); setOldPin(''); setNewPin(''); showToast('PIN diganti'); }
                }}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className="field"><label>PIN lama</label><input inputMode="numeric" value={oldPin} onChange={(e) => setOldPin(e.target.value)} maxLength={6} /></div>
          <div className="field"><label>PIN baru (4–6 digit)</label><input inputMode="numeric" value={newPin} onChange={(e) => setNewPin(e.target.value)} maxLength={6} /></div>
        </Modal>
      )}

      {renameId && (
        <Modal
          title="Ganti nama anak"
          onClose={() => setRenameId(null)}
          actions={
            <>
              <button className="btn dark" onClick={() => setRenameId(null)}>Batal</button>
              <button
                className="btn"
                onClick={async () => {
                  const r = await act('renameprofile', { profileId: renameId, childName: renameValue.trim() });
                  if (r.ok) { setRenameId(null); showToast('Nama diperbarui'); refresh(); }
                }}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className="field">
            <label>Nama anak</label>
            <input value={renameValue} maxLength={24} onChange={(e) => setRenameValue(e.target.value)} />
          </div>
        </Modal>
      )}

      {resetOpen && (
        <Modal title="Reset hewan?" onClose={() => setResetOpen(false)}>
          <p className="sub">Pilih starter baru. Poin, isi rumah, riwayat, dan pengaturan tetap tersimpan.</p>
          <div className="starter-grid">
            {STARTERS.map((c) => (
              <button
                key={c.id}
                className="starter"
                onClick={() =>
                  confirm(`Reset hewan dan mulai dengan ${c.nama}?`, async () => {
                    const r = await act('resetpet', { characterId: c.id });
                    if (r.ok) { setResetOpen(false); showToast('Hewan direset'); }
                  })
                }
              >
                <img src={spriteURL(c, { phase: 'Bayi' }, 80)} alt="" />
                <div className="nm">{c.nama}</div>
                <div className="an">{c.hewan}</div>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

