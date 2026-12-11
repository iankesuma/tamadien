import React, { useEffect, useState } from 'react';
import { SEEDS, SEED_BY_KEY } from '../../../shared/src/catalog';
import { useApp, Pxi, Modal, Section } from '../ui';

function cropArt(seed: string, stage: number) {
  const colors: Record<string, [string, string]> = {
    wortel: ['#e08a2e', '#4f9a5a'], tomat: ['#d94a4a', '#4f9a5a'], jagung: ['#e8c860', '#4f9a5a'],
    semangka: ['#3a8a4a', '#4f9a5a'], kurma: ['#a06a3a', '#3a7a44'],
  };
  const [fruit, leaf] = colors[seed] || ['#e08a2e', '#4f9a5a'];
  const R = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let body = R(2, 14, 12, 2, '#4a3826');
  if (stage === 0) body += R(7, 11, 2, 3, '#6a5a3a') + R(6, 10, 1, 1, leaf) + R(9, 10, 1, 1, leaf);
  if (stage >= 1) body += R(7, 6, 2, 8, '#6a5a3a') + R(4, 7, 3, 2, leaf) + R(9, 6, 3, 2, leaf) + R(3, 9, 3, 2, leaf);
  if (stage >= 2) body += R(3, 3, 2, 3, leaf) + R(11, 4, 2, 3, leaf) + R(6, 4, 2, 2, leaf) + R(8, 2, 2, 2, leaf);
  if (stage >= 3) {
    if (seed === 'wortel') body += R(6, 10, 4, 4, fruit) + R(7, 13, 2, 2, fruit) + R(6, 8, 2, 2, leaf) + R(8, 8, 2, 2, leaf);
    else if (seed === 'tomat') body += R(5, 8, 6, 6, fruit) + R(6, 9, 2, 2, '#ffe0d0') + R(7, 6, 2, 2, leaf);
    else if (seed === 'jagung') body += R(6, 6, 4, 8, fruit) + R(7, 7, 1, 6, '#fff0b0') + R(4, 7, 2, 4, leaf) + R(10, 7, 2, 4, leaf);
    else if (seed === 'semangka') body += R(4, 9, 8, 5, fruit) + R(5, 10, 6, 1, '#7ac07a') + R(7, 11, 1, 2, '#2a2a2a');
    else if (seed === 'kurma') body += R(5, 5, 2, 9, '#8a5a2a') + R(4, 3, 4, 2, leaf) + R(10, 4, 2, 6, '#8a5a2a') + R(10, 6, 2, 2, fruit) + R(11, 9, 2, 2, fruit);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" width="96" height="96">${body}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function Garden() {
  const { state, act, showToast } = useApp();
  const [pickPlot, setPickPlot] = useState<number | null>(null);
  const [, force] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  const now = Date.now();
  const grow = (g: any) => {
    if (!g.seed || !g.planted_at) return 0;
    return Math.min(1, (now - g.planted_at) / g.growMs);
  };
  const ready = (g: any) => g.seed && g.watered && grow(g) >= 1;

  return (
    <div className="page">
      <div className="between">
        <h2 style={{ fontSize: 24 }}>Kebun</h2>
        <span className="pill">{state.counts.gardenReady} siap panen</span>
      </div>
      <p className="sub">Tanam → siram → tunggu tumbuh → panen. Panen memberi poin = XP, kadang item makanan.</p>

      <div className="plots mt12">
        {state.garden.map((g: any) => {
          const stage = g.seed ? (ready(g) ? 3 : grow(g) > 0.66 ? 2 : grow(g) > 0.2 ? 1 : 0) : -1;
          return (
            <div className="plot" key={g.plot}>
              <div className="soil" />
              {g.seed ? (
                <>
                  <div className="sub" style={{ position: 'relative', zIndex: 2, fontWeight: 900 }}>Petak {g.plot + 1}</div>
                  <img className="crop" src={cropArt(g.crop, Math.max(0, stage))} alt={g.seed.name} />
                  <div className="plabel">{ready(g) ? 'Siap Panen!' : !g.watered ? 'Siram yuk' : 'Tumbuh…'}</div>
                  <div className="pbar"><i style={{ width: `${Math.round((g.watered ? grow(g) : 0) * 100)}%` }} /></div>
                  {ready(g) ? (
                    <button className="btn" onClick={async () => { const r = await act('harvestcrop', { plot: g.plot }); if (r.ok) showToast(`Panen! +${r.reward} Poin Berkah`); }}>
                      Panen +{g.seed.reward}
                    </button>
                  ) : !g.watered ? (
                    <button className="btn amber" onClick={async () => { const r = await act('watercrop', { plot: g.plot }); if (r.ok) showToast('Disiram. Tunggu sampai matang ya.'); }}>
                      Siram
                    </button>
                  ) : (
                    <div className="sub center">{Math.ceil((g.growMs - (now - g.planted_at)) / 1000)}s lagi</div>
                  )}
                </>
              ) : (
                <>
                  <div className="sub" style={{ position: 'relative', zIndex: 2, fontWeight: 900 }}>Petak {g.plot + 1}</div>
                  <img className="crop" src={cropArt('wortel', 0)} alt="" style={{ opacity: 0.75 }} />
                  <div className="plabel">Siap ditanami</div>
                  <div className="pbar"><i style={{ width: '0%' }} /></div>
                  <button className="btn ghost" onClick={() => setPickPlot(g.plot)}>Tanam</button>
                </>
              )}
            </div>
          );
        })}
      </div>

      <Section title="Benih" right={<span className="sub">5 jenis</span>}>
        <div className="card">
          {SEEDS.map((s) => (
            <div className="shop-row" key={s.key}>
              <img className="art" src={cropArt(s.key, 3)} style={{ width: 34, height: 34 }} alt="" />
              <div className="grow">
                <div className="nm">{s.name}</div>
                <div className="ef">Tumbuh {s.growSeconds} detik · panen {s.reward}⭐{s.bonusItem ? ` + 1 ${SEED_BY_KEY.get(s.bonusItem)?.name || s.bonusItem}` : ''}</div>
              </div>
              <span className="pr">{s.price}⭐</span>
            </div>
          ))}
        </div>
      </Section>

      <div className="card">
        <div className="card-title">Tips</div>
        <p className="sub">
          Benih dibayar saat menanam. Tanaman baru tumbuh setelah disiram. Bonus tema Penjaga Hutan mempercepat
          pertumbuhan; bunga kurma memberi bonus Kurma Ajwa.
        </p>
      </div>

      {pickPlot !== null && (
        <Modal title="Pilih benih" onClose={() => setPickPlot(null)}>
          {SEEDS.map((s) => (
            <div className="shop-row" key={s.key}>
              <img className="art" src={cropArt(s.key, 3)} style={{ width: 34, height: 34 }} alt="" />
              <div className="grow">
                <div className="nm">{s.name}</div>
                <div className="ef">{s.growSeconds}s · +{s.reward}⭐</div>
              </div>
              <button
                className="btn sm"
                disabled={state.pet.points < s.price}
                onClick={async () => {
                  const r = await act('plantcrop', { plot: pickPlot, seed: s.key });
                  if (r.ok) { setPickPlot(null); showToast(`Menanam ${s.name}`); }
                }}
              >
                {s.price}⭐
              </button>
            </div>
          ))}
        </Modal>
      )}
    </div>
  );
}
