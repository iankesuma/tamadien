import React, { useState } from 'react';
import { STARTERS } from '../../../shared/src/characters';
import { spriteURL } from '../pixel';
import { useApp, Pxi } from '../ui';

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const { act } = useApp();
  const [childName, setChildName] = useState('');
  const [petName, setPetName] = useState('');
  const [charId, setCharId] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const chosen = STARTERS.find((c) => c.id === charId);

  const submit = async () => {
    if (!childName.trim()) return setErr('Isi nama anak dulu ya.');
    if (!charId) return setErr('Pilih satu karakter hewan dulu ya.');
    setSaving(true);
    const r = await act('createpet', {
      childName: childName.trim(),
      petName: petName.trim() || chosen?.nama,
      characterId: charId,
    });
    setSaving(false);
    if (r.ok) onDone();
    else setErr(r.error || 'Gagal membuat profil.');
  };

  return (
    <div className="onb">
      <h1>Tamadien</h1>
      <p className="sub">Telurnya Iman — rawat hewan dari amal terbaikmu.</p>

      <div className="field">
        <label>Nama anak</label>
        <input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Contoh: Ea" maxLength={24} />
      </div>
      <div className="field">
        <label>Nama panggilan hewan (boleh dikosongkan)</label>
        <input value={petName} onChange={(e) => setPetName(e.target.value)} placeholder={chosen?.nama || 'Contoh: Rizky'} maxLength={20} />
      </div>

      <div className="section-title" style={{ marginTop: 6 }}>
        <span>Pilih hewan pertamamu</span>
        <small>{STARTERS.length} karakter starter</small>
      </div>
      <div className="starter-grid">
        {STARTERS.map((c) => (
          <button
            key={c.id}
            className={`starter ${charId === c.id ? 'sel' : ''}`}
            onClick={() => { setCharId(c.id); }}
            type="button"
          >
            <img src={spriteURL(c, { phase: 'Bayi' }, 96)} alt={c.nama} />
            <div className="nm">{c.nama}</div>
            <div className="an">{c.hewan}</div>
            <div className="an">{c.tema} · {c.rarity}</div>
          </button>
        ))}
      </div>

      {err && <p style={{ color: 'var(--berry)', fontWeight: 800, fontSize: 13 }}>{err}</p>}
      <button className="btn block mt12" onClick={submit} disabled={saving}>
        {saving ? 'Menyiapkan…' : 'Mulai petualangan'} <Pxi k="next" size={16} color="#06301f" />
      </button>
      <p className="sub center mt12">
        Poin Berkah diberikan dari tugas sekolah, pekerjaan rumah, dan ibadah yang diverifikasi Ayah/Bunda.
      </p>
    </div>
  );
}
