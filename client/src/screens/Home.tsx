import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, CHAR_BY_ID } from '../../../shared/src/characters';
import { HOME_ITEMS, SHOP_ITEMS } from '../../../shared/src/catalog';
import { cityByName, prayerTimes } from '../../../shared/src/rules';
import { spriteURL, itemURL } from '../pixel';
import { sound } from '../sound';
import { useApp, Pxi, Modal, StatBar, Furn, fmtTime, Section } from '../ui';

const TIPS = [
  'Assalamualaikum! Yuk selesaikan tugas hari ini.',
  'Aku lapar… beri aku wortel manis ya!',
  'Jangan lupa sholat tepat waktu, ya.',
  'Kebun kita butuh disiram, lho.',
  'Bintang di langit malam indah sekali!',
  'Terima kasih sudah merawatku.',
];

const FLOOR_NAMES = ['Lantai 1 — Ruang Keluarga', 'Lantai 2 — Kamar Tidur', 'Lantai 3 — Ruang Ibadah & Bintang'];
const FLOOR_DEFAULT: Record<number, string[]> = { 1: ['sofa', 'rug'], 2: ['bed', 'desk'], 3: ['prayer', 'lamp'] };
const SLOTS = [
  { left: 4, bottom: 3 }, { left: 18, bottom: 3 }, { left: 32, bottom: 3 }, { left: 46, bottom: 3 },
  { left: 60, bottom: 3 }, { left: 74, bottom: 3 }, { left: 88, bottom: 3 }, { left: 10, bottom: 16 },
];

export default function Home() {
  const { state, act, go, setLearnSub, showToast, soundOn } = useApp();
  const pet = state.pet;
  const ch = pet.character || CHAR_BY_ID.get(pet.character_id) || CHARACTERS[0];
  const [floor, setFloor] = useState(1);
  const [pos, setPos] = useState({ x: 30, y: 55 });
  const [bounce, setBounce] = useState(false);
  const [fx, setFx] = useState<{ text: string; id: number } | null>(null);
  const [tip, setTip] = useState(0);
  const [showIdent, setShowIdent] = useState(true);
  const [showHist, setShowHist] = useState(false);
  const [eatOpen, setEatOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [now, setNow] = useState(Date.now());
  const [roomSize, setRoomSize] = useState({ w: 0, h: 0 });
  const roomRef = useRef<HTMLDivElement>(null);

  // ukuran ruangan dipakai untuk mengubah posisi % menjadi translate px (compositor)
  useEffect(() => {
    const el = roomRef.current;
    if (!el) return;
    const measure = () => setRoomSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => {
      setPos({ x: 10 + Math.random() * 62, y: 48 + Math.random() * 20 });
    }, 5200);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 9000);
    return () => clearInterval(iv);
  }, []);

  const city = cityByName(state.settings.city || 'Jakarta');
  const prayer = useMemo(() => prayerTimes(city, new Date(now)), [city, now]);

  const food = state.inventory.filter((i: any) => {
    const item = requireItem(i.item_key);
    return item && item.kind === 'food' && i.qty > 0;
  });
  const critKey = (['hunger', 'happy', 'health', 'clean'] as const).find((k) => pet[k] < 20);
  const critText: Record<string, string> = {
    hunger: 'Kenyang rendah banget — yuk makan!',
    happy: 'Senang rendah — ayo main bersama!',
    health: 'Sehat menurun — istirahat dan makan bergizi!',
    clean: 'Bersih rendah banget — yuk mandi!',
  };

  const doCare = async (kind: 'makan' | 'mandi' | 'main' | 'tidur') => {
    if (kind === 'makan') return setEatOpen(true);
    if (kind === 'tidur') {
      const r = await act('sleep');
      if (r.ok) { setFx({ text: 'Zzz…', id: Date.now() }); sound.play('sleep'); }
      return;
    }
    const key = kind === 'mandi' ? 'sabun' : 'bola';
    const inv = state.inventory.find((i: any) => i.item_key === key && i.qty > 0);
    if (!inv) { showToast(kind === 'mandi' ? 'Sabun Wangi habis. Beli di Toko ya.' : 'Bola Main habis. Beli di Toko ya.', true); return; }
    const r = await act('useitem', { key });
    if (r.ok) {
      setFx({ text: kind === 'mandi' ? '✦ ✦ ✦' : 'Hore!', id: Date.now() });
      sound.play(kind === 'mandi' ? 'bath' : 'play');
    }
  };

  const eat = async (key: string) => {
    const r = await act('useitem', { key });
    if (r.ok) { setEatOpen(false); setFx({ text: 'Nyam nyam!', id: Date.now() }); sound.play('eat'); }
  };

  const onRoomClick = (e: React.MouseEvent) => {
    const el = roomRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setPos({ x: Math.max(2, Math.min(76, x - 8)), y: Math.max(38, Math.min(74, y - 14)) });
  };

  const furniture = state.inventory
    .map((i: any) => HOME_ITEMS.find((h) => h.key === i.item_key))
    .filter(Boolean)
    .filter((h: any) => (state.homeFloors[h.key] ?? h.floor) === floor)
    .slice(0, 8);

  const switchProfile = async (id: string) => {
    if (id === pet.id) return;
    const r = await act('switchprofile', { profileId: id });
    if (r.ok) sound.play('nav');
  };

  return (
    <div className="page">
      <div className="room" ref={roomRef} onClick={onRoomClick}>
        <div className="wall" />
        <div className="window">
          <span className="moon" />
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="star" style={{ left: `${6 + ((i * 37) % 52)}%`, top: `${6 + ((i * 53) % 74)}%` }} />
          ))}
        </div>
        <div className="lamp" />
        <div className="room-clock">{fmtTime(now)}</div>
        <div className="floor" />

        {(FLOOR_DEFAULT[floor] || []).map((k, i) => (
          <Furn key={k + i} k={k} size={i === 0 ? 66 : 46} style={{ left: `${i === 0 ? 66 : 48}%`, bottom: `${i === 0 ? 4 : 13}%` }} />
        ))}
        {furniture.map((h: any, i: number) => (
          <Furn key={h.key} k={h.icon} size={44} style={{ left: `${(SLOTS[i] || SLOTS[0]).left}%`, bottom: `${(SLOTS[i] || SLOTS[0]).bottom}%` }} />
        ))}

        <div className="bubble">{TIPS[tip]}</div>

        <img
          className={`pet ${bounce ? 'bounce' : 'idle'}`}
          src={spriteURL(ch, { phase: pet.phase, equipped: pet.equipped }, 110)}
          alt={pet.name}
          style={{
            ['--px' as any]: `${Math.round((pos.x / 100) * roomSize.w)}px`,
            ['--py' as any]: `${Math.round((pos.y / 100) * roomSize.h)}px`,
          } as React.CSSProperties}
          onClick={(e) => {
            e.stopPropagation();
            setBounce(true);
            sound.play('heart');
            setTimeout(() => setBounce(false), 620);
            setFx({ text: ['Hai!', 'Assalamualaikum!', 'Ceria!', 'Alhamdulillah'][Math.floor(Math.random() * 4)], id: Date.now() });
          }}
        />
        {fx && (
          <div key={fx.id} className="carefx" style={{ left: `${pos.x + 4}%`, top: `${pos.y - 2}%` }} onAnimationEnd={() => setFx(null)}>
            {fx.text}
          </div>
        )}

        <div className="room-nav">
          <button onClick={(e) => { e.stopPropagation(); setFloor((f) => Math.min(3, f + 1)); sound.play('page'); }} aria-label="Lantai atas">
            <Pxi k="up" size={16} color="#bfe3d2" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); setFloor((f) => Math.max(1, f - 1)); sound.play('page'); }} aria-label="Lantai bawah">
            <Pxi k="down" size={16} color="#bfe3d2" />
          </button>
        </div>
        <div className="room-dots">{[1, 2, 3].map((f) => <i key={f} className={f === floor ? 'on' : ''} />)}</div>
        <div className="room-label">{FLOOR_NAMES[floor - 1].split(' — ')[0]} · {FLOOR_NAMES[floor - 1].split(' — ')[1]} <b>{pet.name}</b></div>
      </div>

      <div className="roundmenu">
        <button className="roundbtn" onClick={() => doCare('makan')}><span className="circle"><Pxi k="food" size={24} color="#f2a93b" /></span><span>Makan</span></button>
        <button className="roundbtn" onClick={() => go('tasks')}><span className="circle"><Pxi k="tasks" size={24} color="#5b9bd5" /></span><span>Tugas</span></button>
        <button className="roundbtn" onClick={() => doCare('main')}><span className="circle"><Pxi k="play" size={24} color="#e77f92" /></span><span>Main</span></button>
        <button className="roundbtn" onClick={() => go('garden')}><span className="circle"><Pxi k="garden" size={24} color="#7a6fd0" /></span><span>Kebun</span></button>
        <button className="roundbtn" onClick={() => go('shop')}><span className="circle"><Pxi k="shop" size={24} color="#f2a93b" /></span><span>Toko</span></button>
        <button className="roundbtn" onClick={() => doCare('tidur')}><span className="circle"><Pxi k="sleep" size={24} color="#9dc6e0" /></span><span>Tidur</span></button>
      </div>

      <div className="chiprow">
        <button className="mchip prayer" onClick={() => { setLearnSub('jadwal'); go('learn', 'jadwal'); }}>
          <Pxi k="mosque" size={15} color="#bfe3d2" second="#35c79c" />
          Sholat berikutnya: {prayer.next?.label} {prayer.next?.time} · {prayer.next?.inMinutes} menit lagi
        </button>
      </div>
      {critKey && (
        <button className="mchip crit mt8" onClick={() => document.getElementById('rawat')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
          <Pxi k="warning" size={15} color="#ffd0d8" second="#e77f92" /> {critText[critKey]} Ketuk untuk rawat.
        </button>
      )}
      <div className="chiprow mt8">
        <span className="mchip"><Pxi k="moon" size={14} color="#c9b04a" /> {state.hijri.label}</span>
        <span className="mchip"><Pxi k="book" size={14} /> Hafalan {state.memorization.surahHafal}/{state.memorization.surahTotal} surah · {state.memorization.asmaHafal}/{state.memorization.asmaTotal} asma</span>
        {state.streak > 0 && <span className="mchip"><Pxi k="star" size={14} color="#f2a93b" /> Streak {state.streak} hari</span>}
      </div>

      <Section title="Profil anak" right={<span className="sub">{state.profiles.length}/4</span>}>
        <div className="row wrap">
          {state.profiles.map((p: any) => {
            const c = CHAR_BY_ID.get(p.character_id) || CHARACTERS[0];
            return (
              <button
                key={p.id}
                className="mchip"
                style={{ borderColor: p.id === pet.id ? 'var(--accent)' : undefined, background: p.id === pet.id ? 'var(--accent-soft)' : undefined }}
                onClick={() => switchProfile(p.id)}
              >
                <img src={spriteURL(c, { phase: p.phase }, 64)} alt="" style={{ width: 24, height: 24 }} />
                {p.child_name} · Lv {p.level}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Quest Harian" right={<span className="sub">3 quest · poin = XP</span>}>
        <div className="quest-card">
          {state.quests.map((q: any) => (
            <div className="quest-row" key={q.key}>
              <div className="grow">
                <div style={{ fontWeight: 800, fontSize: 12.5 }}>{q.label}</div>
                <div className="qbar mt8"><i style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} /></div>
              </div>
              <div className="center" style={{ minWidth: 52 }}>
                <div className="sub" style={{ fontSize: 11, fontWeight: 900, color: 'var(--text)' }}>{Math.min(q.progress, q.target)}/{q.target}</div>
                <div className="qreward">⭐{q.reward}</div>
              </div>
              <button
                className="btn sm"
                disabled={!q.ready || q.claimed}
                onClick={async () => {
                  const r = await act('claimquestreward', { quest: q.key });
                  if (r.ok) { sound.play('quest'); showToast(`Quest selesai! +${r.reward} Poin Berkah`); }
                }}
              >
                {q.claimed ? 'Selesai' : q.ready ? 'Klaim' : 'Belum'}
              </button>
            </div>
          ))}
        </div>
      </Section>

      <div className="card">
        <div className="collapse-head" onClick={() => setShowIdent((v) => !v)}>
          <div className="ident grow">
            <img className="avatar" src={spriteURL(ch, { phase: pet.phase, equipped: pet.equipped }, 110)} alt="" />
            <div className="grow">
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 17 }}>{pet.name} si {ch.hewan}</div>
              <div className="sub">Fase {pet.phase} · Level {pet.level},{String(pet.xpIntoLevel).padStart(2, '0')} · XP {pet.xp}</div>
            </div>
          </div>
          <Pxi k={showIdent ? 'up' : 'down'} size={16} />
        </div>
        {showIdent && (
          <>
            <div className="statbars">
              <StatBar k="hunger" label="Kenyang" value={pet.hunger} />
              <StatBar k="happy" label="Senang" value={pet.happy} />
              <StatBar k="health" label="Sehat" value={pet.health} />
              <StatBar k="clean" label="Bersih" value={pet.clean} />
            </div>
            <div className="sub mt8">Karakter: {ch.nama} · {ch.hewan} · {ch.tema} ({ch.rarity})</div>
            <button
              className="btn dark sm mt8"
              onClick={() => { setNewName(pet.name); setRenameOpen(true); }}
            >
              <Pxi k="char" size={14} /> Ubah nama hewan
            </button>
          </>
        )}
      </div>

      <div id="rawat">
        <Section title={`Rawat ${pet.name}`} right={<span className="sub">{pet.phase === 'Telur' ? 'rawat telur' : 'pilih perawatan'}</span>}>
          {pet.phase === 'Telur' ? (
            <div className="care-row">
              <button className="btn dark" onClick={async () => { const r = await act('careegg', { kind: 'hangat' }); if (r.ok) { setFx({ text: 'Hangat…', id: Date.now() }); sound.play('care'); } }}>Hangatkan</button>
              <button className="btn dark" onClick={async () => { const r = await act('careegg', { kind: 'usap' }); if (r.ok) { setFx({ text: 'Usap lembut', id: Date.now() }); sound.play('care'); } }}>Usap</button>
              <button className="btn dark" onClick={async () => { const r = await act('careegg', { kind: 'bersih' }); if (r.ok) { setFx({ text: 'Bersih!', id: Date.now() }); sound.play('bath'); } }}>Bersihkan</button>
              <button className="btn dark" onClick={() => doCare('tidur')}>Tidur</button>
            </div>
          ) : (
            <div className="care-row">
              <button className="btn dark" onClick={() => doCare('makan')}>Makan</button>
              <button className="btn dark" onClick={() => doCare('mandi')}>Mandi</button>
              <button className="btn dark" onClick={() => doCare('main')}>Main</button>
              <button className="btn dark" onClick={() => doCare('tidur')}>Tidur</button>
            </div>
          )}
        </Section>
      </div>

      <div className="card">
        <div className="collapse-head" onClick={() => setShowHist((v) => !v)}>
          <div className="card-title" style={{ margin: 0 }}>Riwayat aktivitas</div>
          <Pxi k={showHist ? 'up' : 'down'} size={16} />
        </div>
        {showHist && (
          <div className="history">
            {state.activity.slice(0, 10).map((a: any) => (
              <div className="hist-row" key={a.id}>
                <span className="ellipsis">{a.text}</span>
                <b>{a.delta > 0 ? '+' : ''}{a.delta !== 0 ? a.delta : ''}</b>
              </div>
            ))}
            {!state.activity.length && <div className="sub">Belum ada aktivitas.</div>}
          </div>
        )}
      </div>

      {renameOpen && (
        <Modal
          title="Nama panggilan hewan"
          onClose={() => setRenameOpen(false)}
          actions={
            <>
              <button className="btn dark" onClick={() => setRenameOpen(false)}>Batal</button>
              <button
                className="btn"
                onClick={async () => {
                  const r = await act('renamepet', { name: newName.trim() });
                  if (r.ok) { setRenameOpen(false); showToast('Nama hewan diperbarui'); }
                }}
              >
                Simpan
              </button>
            </>
          }
        >
          <div className="field">
            <label>Nama hewan</label>
            <input value={newName} maxLength={20} onChange={(e) => setNewName(e.target.value)} />
          </div>
        </Modal>
      )}

      {eatOpen && (
        <Modal
          title="Beri makan"
          onClose={() => setEatOpen(false)}
          actions={<button className="btn dark block" onClick={() => { setEatOpen(false); go('shop'); }}>Buka Toko</button>}
        >
          {food.length === 0 && <p className="sub">Belum ada makanan di tas. Beli di Toko dulu ya.</p>}
          {food.map((i: any) => {
            const item = requireItem(i.item_key)!;
            return (
              <div className="shop-row" key={i.item_key}>
                <img className="art" src={itemURL(item.icon, 40)} alt="" />
                <div className="grow">
                  <div className="nm">{item.name} ×{i.qty}</div>
                  <div className="ef">{Object.entries(item.effects || {}).map(([k, v]) => `${labelStat(k)} +${v}`).join(', ')}</div>
                </div>
                <button className="btn sm" onClick={() => eat(i.item_key)}>Beri</button>
              </div>
            );
          })}
        </Modal>
      )}
    </div>
  );
}

function requireItem(key: string) {
  return SHOP_ITEMS.find((i) => i.key === key);
}
function labelStat(k: string) {
  return ({ hunger: 'Kenyang', happy: 'Senang', health: 'Sehat', clean: 'Bersih' } as any)[k] || k;
}
