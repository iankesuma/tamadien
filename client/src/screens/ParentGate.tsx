import React, { useEffect, useState } from 'react';
import { useApp, Pxi } from '../ui';

export default function ParentGate({ onBack, onOpen }: { onBack: () => void; onOpen: () => void }) {
  const { state, act, showToast } = useApp();
  const pinSet = state?.parent?.pinSet ?? false;
  const [mode, setMode] = useState<'enter' | 'setup' | 'confirm'>(pinSet ? 'enter' : 'setup');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pinSet) setMode('setup');
  }, [pinSet]);

  const push = (d: string) => {
    if (pin.length >= 6) return;
    setPin((p) => p + d);
    setErr('');
  };

  const submit = async () => {
    if (mode === 'setup') {
      if (!/^\d{4,6}$/.test(pin)) return setErr('PIN harus 4–6 digit.');
      setFirstPin(pin);
      setPin('');
      setMode('confirm');
      return;
    }
    if (mode === 'confirm') {
      if (pin !== firstPin) { setErr('PIN tidak sama. Ulangi ya.'); setPin(''); setMode('setup'); return; }
      setBusy(true);
      const r = await act('setuppin', { pin });
      setBusy(false);
      if (r.ok) { showToast('PIN tersimpan. Sesi orang tua 15 menit.'); onOpen(); }
      else setErr(r.error || 'Gagal menyimpan PIN.');
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) return setErr('PIN harus 4–6 digit.');
    setBusy(true);
    const r = await act('verifypin', { pin });
    setBusy(false);
    if (r.ok) { onOpen(); return; }
    setErr(r.error || 'PIN salah.');
    setPin('');
  };

  return (
    <div className="pin-screen">
      <div className="between">
        <button className="btn dark sm" onClick={onBack}><Pxi k="back" size={14} /> Kembali</button>
        <span className="pill"><Pxi k="lock" size={12} /> Mode Orang Tua</span>
      </div>

      <div className="center mt16">
        <h1 style={{ fontSize: 26 }}>{mode === 'setup' ? 'Buat PIN Orang Tua' : mode === 'confirm' ? 'Ulangi PIN' : 'Masuk Mode Orang Tua'}</h1>
        <p className="sub">
          {mode === 'setup'
            ? 'PIN 4–6 digit buatan Ayah/Bunda sendiri. Tidak ada PIN bawaan.'
            : mode === 'confirm'
              ? 'Masukkan PIN yang sama sekali lagi.'
              : 'Masukkan PIN untuk membuka verifikasi, dashboard, dan pengaturan.'}
        </p>
        <div className="pin-dots">
          {Array.from({ length: 6 }, (_, i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
        </div>
      </div>

      <div className="pinpad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => push(d)}>{d}</button>
        ))}
        <button className="wide" onClick={() => setPin('')}>Hapus</button>
        <button onClick={() => push('0')}>0</button>
        <button className="wide" onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
      </div>
      <div className="pin-err">{err}</div>
      <button className="btn block" onClick={submit} disabled={busy || pin.length < 4}>
        {busy ? 'Memeriksa…' : mode === 'setup' ? 'Simpan PIN' : mode === 'confirm' ? 'Konfirmasi PIN' : 'Masuk'}
      </button>
      <p className="sub center mt12">Sesi orang tua berlaku 15 menit. Biometrik/sidik jari belum tersedia di build ini.</p>
    </div>
  );
}
