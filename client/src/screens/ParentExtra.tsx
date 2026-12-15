import React, { useState } from 'react';
import { useApp, Section, Toggle, Modal } from '../ui';

// ---------- kartu rapor 7 hari (bisa dibagikan ke WhatsApp) ----------
function drawCard(p: any, days: string[]): HTMLCanvasElement {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  // latar
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b2a22'); g.addColorStop(1, '#06120e');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#1f5c49'; x.lineWidth = 8; x.strokeRect(24, 24, W - 48, H - 48);

  x.fillStyle = '#35c79c';
  x.font = '900 46px system-ui, sans-serif';
  x.fillText('TAMADIEN', 72, 120);
  x.fillStyle = '#9db8ac';
  x.font = '600 30px system-ui, sans-serif';
  x.fillText('Rapor 7 hari terakhir', 72, 168);

  x.fillStyle = '#ffffff';
  x.font = '900 64px system-ui, sans-serif';
  x.fillText(String(p.child_name || 'Anak'), 72, 280);
  x.fillStyle = '#bfe3d2';
  x.font = '600 34px system-ui, sans-serif';
  x.fillText(`${p.name} · Lv ${p.level} · ${p.phase}`, 72, 330);

  const rows: [string, string][] = [
    ['Tugas diverifikasi', `${p.tasks7} tugas`],
    ['Ibadah / Sekolah / Rumah', `${p.byCat.ibadah} / ${p.byCat.sekolah} / ${p.byCat.rumah}`],
    ['Streak ibadah', `${p.streak} hari`],
    ['Hafalan', `${p.surahHafal}/37 surah · ${p.asmaHafal}/99 asma`],
    ['Lencana', `${p.badges}/23`],
    ['Hari terbaik', `${p.bestDay?.day || '-'} · ${p.bestDay?.points || 0} poin`],
  ];
  let y = 430;
  for (const [k, v] of rows) {
    x.fillStyle = '#0f3a2e'; x.fillRect(72, y - 40, W - 144, 96);
    x.fillStyle = '#9db8ac'; x.font = '600 30px system-ui, sans-serif';
    x.fillText(k, 104, y + 20);
    x.fillStyle = '#ffffff'; x.font = '900 34px system-ui, sans-serif';
    x.textAlign = 'right'; x.fillText(v, W - 104, y + 20); x.textAlign = 'left';
    y += 120;
  }

  // grafik batang poin harian
  const max = Math.max(1, ...p.perDay);
  const bw = (W - 200) / days.length;
  x.fillStyle = '#1f5c49';
  days.forEach((d: string, i: number) => {
    const h = Math.max(10, (p.perDay[i] / max) * 220);
    x.fillStyle = i === days.length - 1 ? '#35c79c' : '#2a7d63';
    x.fillRect(100 + i * bw, H - 150 - h, bw - 14, h);
  });
  x.fillStyle = '#9db8ac'; x.font = '600 24px system-ui, sans-serif';
  x.fillText('Poin harian', 100, H - 190);
  x.fillStyle = '#6f8f83'; x.font = '500 24px system-ui, sans-serif';
  x.fillText('Tamadien — telurnya iman', 72, H - 60);
  return c;
}

async function shareCard(p: any, days: string[]) {
  const canvas = drawCard(p, days);
  const name = `rapor-${String(p.child_name || 'anak').toLowerCase().replace(/\s+/g, '-')}.png`;
  const blob: Blob | null = await new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
  if (!blob) return false;
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as any;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], title: 'Rapor Tamadien' }); return true; } catch { /* batal */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

export function WeeklyReport({ dash }: { dash: any }) {
  const { showToast } = useApp();
  const [busy, setBusy] = useState(false);
  if (!dash?.profiles?.length) return null;
  return (
    <Section title="Rapor Mingguan" right={<span className="sub">7 hari terakhir</span>}>
      {dash.profiles.map((p: any) => (
        <div className="card" key={`rep-${p.id}`}>
          <div className="row between">
            <b>{p.child_name}</b>
            <span className="pill">{p.tasks7} tugas</span>
          </div>
          <p className="sub mt8">
            Ibadah {p.byCat.ibadah} · Sekolah {p.byCat.sekolah} · Rumah {p.byCat.rumah} · streak {p.streak} hari
          </p>
          <p className="sub mt8">
            Hari terbaik: {p.bestDay?.day || '-'} ({p.bestDay?.points || 0} poin) · hafalan {p.surahHafal}/37 surah
          </p>
          <button
            className="btn block mt8"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await shareCard(p, dash.days);
              setBusy(false);
              showToast(ok ? 'Kartu rapor siap dibagikan.' : 'Gagal membuat kartu.', !ok);
            }}
          >
            Bagikan kartu rapor
          </button>
        </div>
      ))}
    </Section>
  );
}

export function PlayRules({ reload }: { reload: () => void }) {
  const { act, showToast, state } = useApp();
  const rules = state.settings || {};
  const [lock, setLock] = useState<boolean>(!!rules.lockGames);
  const [limit, setLimit] = useState<number>(Number(rules.playLimitMin || 0));
  const [saved, setSaved] = useState(true);

  const save = async (nextLock = lock, nextLimit = limit) => {
    const r = await act('setplayrules', { lockGames: nextLock, playLimitMin: nextLimit });
    if (r.ok) { showToast('Aturan main disimpan.'); setSaved(true); reload(); }
    else showToast(r.error || 'Gagal menyimpan.', true);
  };

  return (
    <Section title="Aturan Main">
      <div className="card">
        <div className="row between">
          <div className="grow">
            <b>Kunci mini-game</b>
            <p className="sub mt8">Terbuka setelah minimal satu tugas hari ini diverifikasi.</p>
          </div>
          <Toggle on={lock} onClick={() => { setLock(!lock); setSaved(false); save(!lock, limit); }} />
        </div>
        <div className="row between mt12">
          <div className="grow">
            <b>Batas main harian</b>
            <p className="sub mt8">0 = tanpa batas. Maksimal 180 menit.</p>
          </div>
          <input
            className="input"
            type="number"
            min={0}
            max={180}
            value={limit}
            style={{ width: 88 }}
            onChange={(e) => { setLimit(Math.max(0, Math.min(180, Number(e.target.value) || 0))); setSaved(false); }}
            onBlur={() => save()}
          />
        </div>
        <button className="btn block mt8" disabled={saved} onClick={() => save()}>
          {saved ? 'Tersimpan' : 'Simpan aturan'}
        </button>
      </div>
    </Section>
  );
}

export function HolidayCard({ reload }: { reload: () => void }) {
  const { act, showToast, state } = useApp();
  const rules = state.settings || {};
  const [from, setFrom] = useState<string>(rules.holidayFrom || '');
  const [to, setTo] = useState<string>(rules.holidayTo || '');
  return (
    <Section title="Mode Libur">
      <div className="card">
        <p className="sub">Saat sakit atau mudik, streak tidak putus dan tugas tidak dihitung.</p>
        <div className="row mt8" style={{ gap: 8 }}>
          <input className="input grow" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="input grow" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="row mt8">
          <button
            className="btn grow"
            onClick={async () => {
              const r = await act('setholiday', { from, to });
              if (r.ok) { showToast(r.holidayTo ? 'Mode libur aktif.' : 'Mode libur dimatikan.'); reload(); }
              else showToast(r.error || 'Gagal menyimpan.', true);
            }}
          >
            Simpan
          </button>
          <button
            className="btn dark"
            onClick={async () => {
              setFrom(''); setTo('');
              const r = await act('setholiday', { from: '', to: '' });
              if (r.ok) { showToast('Mode libur dimatikan.'); reload(); }
            }}
          >
            Matikan
          </button>
        </div>
        {rules.holidayTo ? <p className="sub mt8">Aktif sampai {rules.holidayTo}</p> : null}
      </div>
    </Section>
  );
}

export function BackupCard() {
  const { showToast, state } = useApp();
  const [importOpen, setImportOpen] = useState(false);
  const [text, setText] = useState('');

  const doExport = async () => {
    const mod = await import('../local');
    const raw = localStorage.getItem('tamadien_db_v1');
    let data: any = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
    if (!data) { showToast('Tidak ada data untuk dicadangkan.', true); return; }
    const { text: body, child } = (mod as any).backupText(data) as { text: string; child: string };
    const file = new File([body], `tamadien-${(child || 'anak').toLowerCase().replace(/\s+/g, '-')}.tamadien`, { type: 'application/json' });
    const nav = navigator as any;
    if (nav.canShare?.({ files: [file] })) {
      try { await nav.share({ files: [file], title: 'Cadangan Tamadien' }); return; } catch { /* batal */ }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('Berkas cadangan dibuat.');
  };

  return (
    <Section title="Cadangkan & Pulihkan">
      <div className="card">
        <p className="sub">Simpan berkas cadangan ke WhatsApp/Drive. Satu berkas berisi semua profil anak, poin, dan lencana.</p>
        <button className="btn block mt8" onClick={doExport}>Buat berkas cadangan</button>
        <button className="btn dark block mt8" onClick={() => setImportOpen(true)}>Pulihkan dari berkas</button>
        <p className="sub mt8">Profil: {state?.profiles?.length || 0}</p>
      </div>
      {importOpen && (
        <Modal title="Pulihkan data" onClose={() => setImportOpen(false)}>
          <p className="sub">Pilih berkas .tamadien atau tempel isinya. Data saat ini akan diganti.</p>
          <input
            className="input mt8"
            type="file"
            accept=".tamadien,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const body = await f.text();
              const mod = await import('../local');
              const r = (await (mod as any).restoreBackup(body)) as { ok: boolean; child?: string; error?: string };
              if (r.ok) { showToast(`Data ${r.child || ''} dipulihkan.`); setTimeout(() => location.reload(), 700); }
              else showToast(r.error || 'Berkas tidak valid.', true);
            }}
          />
          <textarea
            className="input mt8"
            rows={5}
            placeholder="…atau tempel isi berkas di sini"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            className="btn block mt8"
            disabled={!text.trim()}
            onClick={async () => {
              const mod = await import('../local');
              const r = (await (mod as any).restoreBackup(text)) as { ok: boolean; child?: string; error?: string };
              if (r.ok) { showToast(`Data ${r.child || ''} dipulihkan.`); setTimeout(() => location.reload(), 700); }
              else showToast(r.error || 'Berkas tidak valid.', true);
            }}
          >
            Pulihkan
          </button>
        </Modal>
      )}
    </Section>
  );
}
