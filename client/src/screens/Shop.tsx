import React, { useMemo, useState } from 'react';
import { ACCESSORIES, CONSUMABLES, HOME_ITEMS, HOME_BY_KEY } from '../../../shared/src/catalog';
import { furnitureURL, itemURL } from '../pixel';
import { useApp, Pxi, Section, Empty } from '../ui';

const STAT_LABEL: Record<string, string> = { hunger: 'Kenyang', happy: 'Senang', health: 'Sehat', clean: 'Bersih' };

export default function Shop() {
  const { state, act, showToast } = useApp();
  const [q, setQ] = useState('');
  const pet = state.pet;
  const ownedHome = useMemo(() => {
    const set = new Set<string>();
    state.inventory.forEach((i: any) => { if (i.qty > 0 && HOME_BY_KEY.has(i.item_key)) set.add(i.item_key); });
    return set;
  }, [state.inventory]);

  const match = (name: string) => !q.trim() || name.toLowerCase().includes(q.toLowerCase());
  const consum = CONSUMABLES.filter((i) => match(i.name));
  const accs = ACCESSORIES.filter((i) => match(i.name));
  const floors = [1, 2, 3].map((f) => ({ f, items: HOME_ITEMS.filter((h) => h.floor === f && match(h.name)) }));

  const buy = async (key: string, name: string) => {
    const r = await act('buyitem', { key });
    if (r.ok) showToast(`${name} dibeli`);
  };

  return (
    <div className="page">
      <div className="between">
        <h2 style={{ fontSize: 24 }}>Toko</h2>
        <span className="pill">⭐ {pet.points}</span>
      </div>
      <div className="searchbar">
        <Pxi k="search" size={18} />
        <input placeholder="Cari item, aksesoris, isi rumah…" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="btn sm dark" onClick={() => setQ('')}>×</button>}
      </div>

      {consum.length > 0 && (
        <Section title="Makanan & Perawatan" right={<span className="sub">habis pakai</span>}>
          <div className="card">
            {consum.map((i) => {
              const inv = state.inventory.find((x: any) => x.item_key === i.key);
              return (
                <div className="shop-row" key={i.key}>
                  <img className="art" src={itemURL(i.icon, 40)} alt="" />
                  <div className="grow">
                    <div className="nm">{i.name} {inv?.qty ? <span className="sub">×{inv.qty}</span> : null}</div>
                    <div className="ef">{Object.entries(i.effects || {}).map(([k, v]) => `${STAT_LABEL[k]} +${v}`).join(' · ')}</div>
                  </div>
                  <span className="pr">{i.price}⭐</span>
                  <button className="btn sm" disabled={pet.points < i.price} onClick={() => buy(i.key, i.name)}>Beli</button>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {accs.length > 0 && (
        <Section title="Aksesoris Wardrobe" right={<span className="sub">sekali beli</span>}>
          <div className="card">
            {accs.map((i) => {
              const inv = state.inventory.find((x: any) => x.item_key === i.key);
              const equipped = pet.equipped?.[i.slot!] === i.key;
              const locked = !!i.minLevel && pet.level < i.minLevel;
              return (
                <div className="shop-row" key={i.key}>
                  <div className="art" style={{ display: 'grid', placeItems: 'center' }}><Pxi k="char" size={22} /></div>
                  <div className="grow">
                    <div className="nm">{i.name}</div>
                    <div className="ef">{i.slot}{i.rarity ? ` · ${i.rarity} · min Lv ${i.minLevel}` : ''}{equipped ? ' · dipakai' : ''}</div>
                  </div>
                  {inv ? (
                    <button className="btn sm dark" onClick={async () => { const r = await act('equipitem', { key: i.key }); if (r.ok) showToast(equipped ? 'Dilepas' : 'Dipakai'); }}>
                      {equipped ? 'Lepas' : 'Pakai'}
                    </button>
                  ) : (
                    <button className="btn sm" disabled={locked || pet.points < i.price} onClick={() => buy(i.key, i.name)}>
                      {locked ? `Lv ${i.minLevel}` : `${i.price}⭐`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {floors.map(({ f, items }) => items.length > 0 && (
        <Section key={f} title={`Isi Rumah — Lantai ${f}`} right={<span className="sub">{items.length} item</span>}>
          <div className="card">
            {items.map((h) => {
              const owned = ownedHome.has(h.key);
              return (
                <div className="shop-row" key={h.key}>
                  <img className="art" src={furnitureURL(h.icon, 40)} alt="" />
                  <div className="grow">
                    <div className="nm">{h.name}</div>
                    <div className="ef">{h.permanent ? 'menempel permanen' : 'bisa dipindah lantai'}{owned ? ' · sudah dimiliki' : ''}</div>
                  </div>
                  <span className="pr">{h.price}⭐</span>
                  <button className="btn sm" disabled={owned || pet.points < h.price} onClick={() => buy(h.key, h.name)}>
                    {owned ? 'Dimiliki' : 'Beli'}
                  </button>
                </div>
              );
            })}
          </div>
        </Section>
      ))}

      <Section title="Isi Rumahku" right={<span className="sub">pindah antar lantai</span>}>
        <div className="card">
          {state.inventory.filter((i: any) => HOME_BY_KEY.has(i.item_key) && i.qty > 0).map((i: any) => {
            const h = HOME_BY_KEY.get(i.item_key)!;
            const floor = state.homeFloors?.[i.item_key] ?? h.floor;
            return (
              <div className="shop-row" key={i.item_key}>
                <img className="art" src={furnitureURL(h.icon, 40)} alt="" />
                <div className="grow">
                  <div className="nm">{h.name}</div>
                  <div className="ef">Lantai {floor}{h.permanent ? ' · permanen' : ''}</div>
                </div>
                {!h.permanent && (
                  <div className="row" style={{ gap: 4 }}>
                    {[1, 2, 3].map((f) => (
                      <button
                        key={f}
                        className={`btn sm ${floor === f ? '' : 'dark'}`}
                        onClick={async () => { const r = await act('movehomeitem', { key: i.item_key, floor: f }); if (r.ok) showToast(`Dipindah ke lantai ${f}`); }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {!state.inventory.some((i: any) => HOME_BY_KEY.has(i.item_key) && i.qty > 0) && (
            <p className="sub">Belum ada isi rumah. Beli dari daftar di atas, lalu pindahkan ke lantai favoritmu.</p>
          )}
        </div>
      </Section>

      {!consum.length && !accs.length && floors.every((f) => !f.items.length) && (
        <Empty text="Tidak ada item yang cocok. Coba kata lain." icon="search" />
      )}
    </div>
  );
}
