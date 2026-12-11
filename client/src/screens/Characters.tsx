import React, { useMemo, useState } from 'react';
import { ACCESSORIES, EGG_PRICE } from '../../../shared/src/catalog';
import { BUY_CHARS, CHARACTERS, TEMAS, type Character } from '../../../shared/src/characters';
import { spriteURL, iconURL } from '../pixel';
import { useApp, Modal, Pxi, Empty, Section } from '../ui';

const RAR = ['Biasa', 'Langka', 'Epik', 'Legenda'];

export default function Characters() {
  const { state, act, showToast } = useApp();
  const pet = state.pet;
  const [q, setQ] = useState('');
  const [jalur, setJalur] = useState<'semua' | 'b' | 'g'>('semua');
  const [rar, setRar] = useState<string>('semua');
  const [tema, setTema] = useState<string>('semua');
  const [hatch, setHatch] = useState<Character | null>(null);
  const owned = new Set(pet ? [] : []);
  (state.owned || []).forEach((id: string) => owned.add(id));

  const list = useMemo(() => {
    return CHARACTERS.filter((c) => {
      if (jalur !== 'semua' && c.lane !== jalur) return false;
      if (rar !== 'semua' && c.rarity !== rar) return false;
      if (tema !== 'semua' && c.tema !== tema) return false;
      if (q.trim()) {
        const s = q.toLowerCase();
        if (!c.nama.toLowerCase().includes(s) && !c.hewan.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [q, jalur, rar, tema]);

  const unlockedBadges = state.badges.filter((b: any) => b.unlocked).length;

  const statusFor = (c: Character) => {
    if (owned.has(c.id)) return { text: 'Dimiliki', cls: '' };
    if (c.type === 'starter') return { text: 'Starter', cls: 'lock' };
    if (c.type === 'level') return { text: `${c.level <= pet.level ? 'Terbuka' : 'Terkunci'} Lv ${c.level}`, cls: c.level <= pet.level ? '' : 'lock' };
    return { text: `${c.price} ⭐`, cls: 'buy' };
  };

  const buy = async (c: Character) => {
    const r = await act('buycharacter', { characterId: c.id });
    if (r.ok) showToast(`${c.nama} masuk koleksi!`);
  };

  return (
    <div className="page">
      <div className="between">
        <h2 style={{ fontSize: 24 }}>Karakter</h2>
        <span className="pill">{state.owned.length}/100 koleksi</span>
      </div>

      <Section title="Lencana Pencapaian" right={<span className="sub">{unlockedBadges}/23 terbuka</span>}>
        <div className="badgegrid">
          {state.badges.map((b: any) => (
            <div key={b.key} className={`badge-cell ${b.unlocked ? 'unlocked' : 'locked'}`} title={b.desc}>
              <img src={iconURL(b.unlocked ? 'badge' : 'lock', b.unlocked ? '#f2a93b' : '#9db8ac', b.unlocked ? '#f2a93b' : '#5f7268')} alt="" />
              <div className="bname">{b.name}</div>
              {b.unlocked ? <div className="bdate">terbuka</div> : <div className="bprog">{b.progress}/{b.target}</div>}
            </div>
          ))}
        </div>
        <p className="sub mt8">Lencana hanya perayaan — tanpa hadiah poin.</p>
      </Section>

      <div className="card">
        <div className="between">
          <div>
            <div className="card-title" style={{ marginBottom: 2 }}><Pxi k="egg" size={18} color="#f2a93b" /> Telur Kejutan</div>
            <p className="sub">Karakter acak tipe beli yang belum dimiliki.</p>
          </div>
          <button
            className="btn amber"
            disabled={pet.points < EGG_PRICE}
            onClick={async () => {
              const r = await act('buyegg');
              if (r.ok) setHatch(r.character);
            }}
          >
            {EGG_PRICE} ⭐
          </button>
        </div>
      </div>

      <Section title="Galeri 100 Karakter" right={<span className="sub">{list.length} tampil</span>}>
        <div className="searchbar">
          <Pxi k="search" size={18} />
          <input placeholder="Cari nama atau hewan…" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button className="btn sm dark" onClick={() => setQ('')}>×</button>}
        </div>
        <div className="filters">
          {([['semua', 'Semua jalur'], ['b', 'Putra b1–b50'], ['g', 'Putri g1–g50']] as const).map(([k, l]) => (
            <button key={k} className={`f ${jalur === k ? 'active' : ''}`} onClick={() => setJalur(k as any)}>{l}</button>
          ))}
        </div>
        <div className="filters">
          {['semua', ...RAR].map((r) => (
            <button key={r} className={`f ${rar === r ? 'active' : ''}`} onClick={() => setRar(r)}>{r === 'semua' ? 'Semua kelangkaan' : r}</button>
          ))}
        </div>
        <div className="filters">
          {['semua', ...TEMAS].map((t) => (
            <button key={t} className={`f ${tema === t ? 'active' : ''}`} onClick={() => setTema(t)}>{t === 'semua' ? 'Semua elemen' : t}</button>
          ))}
        </div>

        {!list.length && <Empty text="Karakter tidak ditemukan. Coba kata lain." icon="search" />}
        <div className="chargrid">
          {list.map((c) => {
            const st = statusFor(c);
            const isOwned = owned.has(c.id);
            return (
              <div key={c.id} className={`charcard ${isOwned ? 'owned' : ''}`}>
                <div className="rar">{c.rarity}</div>
                <img className="sp" src={spriteURL(c, { phase: c.id === pet.character_id ? pet.phase : 'Remaja' }, 96)} alt={c.nama} />
                <div className="nm">{c.id} · {c.nama}</div>
                <div className="an">{c.hewan}</div>
                <div className="tm">{c.tema} · {c.rarity}</div>
                <div className={`st ${st.cls}`}>{st.text}</div>
                {c.type === 'beli' && !isOwned && (
                  <button className="btn sm amber" disabled={pet.points < c.price} onClick={() => buy(c)}>
                    Beli {c.price}⭐
                  </button>
                )}
                {isOwned && c.type !== 'beli' && <div className="st">✓ dimiliki</div>}
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Wardrobe" right={<span className="sub">satu aksesoris per slot</span>}>
        <div className="wardrobe">
          {ACCESSORIES.map((a) => {
            const inv = state.inventory.find((i: any) => i.item_key === a.key && i.qty > 0);
            const equipped = pet.equipped?.[a.slot!] === a.key;
            const locked = !!a.minLevel && pet.level < a.minLevel;
            return (
              <div key={a.key} className={`witem ${equipped ? 'equipped' : ''}`}>
                <div className="between">
                  <div className="nm" style={{ fontWeight: 900, fontSize: 13 }}>{a.name}</div>
                  <span className="pill">{a.slot}</span>
                </div>
                <div className="sub">{a.price}⭐ {a.rarity ? `· ${a.rarity} · min Lv ${a.minLevel}` : ''}</div>
                {!inv ? (
                  <button className="btn sm mt8" disabled={locked || pet.points < a.price} onClick={async () => { const r = await act('buyitem', { key: a.key }); if (r.ok) showToast(`${a.name} dibeli`); }}>
                    {locked ? `Butuh Lv ${a.minLevel}` : `Beli ${a.price}⭐`}
                  </button>
                ) : (
                  <button className="btn sm dark mt8" onClick={async () => { const r = await act('equipitem', { key: a.key }); if (r.ok) showToast(equipped ? 'Dilepas' : 'Dipakai'); }}>
                    {equipped ? 'Lepas' : 'Pakai'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      {hatch && (
        <Modal
          title="Telur Kejutan menetas!"
          onClose={() => setHatch(null)}
          actions={<button className="btn block" onClick={() => setHatch(null)}>Alhamdulillah</button>}
        >
          <div className="celebrate">
            <img src={spriteURL(hatch, { phase: 'Remaja' }, 140)} alt={hatch.nama} style={{ width: 140, height: 140, imageRendering: 'pixelated' }} />
            <h3>{hatch.nama} si {hatch.hewan}</h3>
            <p className="sub">{hatch.tema} · {hatch.rarity}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
