import React, { useEffect, useState } from 'react';
import { CHARACTERS } from '../../../shared/src/characters';
import { spriteURL } from '../pixel';

export default function Splash({ onDone }: { onDone: () => void }) {
  const [seg, setSeg] = useState(0);
  const [fade, setFade] = useState(false);
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = reduced ? 700 : 2400;

  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const pct = Math.min(1, (Date.now() - start) / total);
      setSeg(Math.round(pct * 10));
      if (pct >= 1) clearInterval(iv);
    }, 60);
    const t1 = setTimeout(() => setFade(true), total + 300);
    const t2 = setTimeout(onDone, total + 800);
    return () => { clearInterval(iv); clearTimeout(t1); clearTimeout(t2); };
  }, [onDone, total]);

  const egg = CHARACTERS[0];

  return (
    <div className={`splash ${fade ? 'fade' : ''}`}>
      <button className="skipbtn" onClick={onDone}>LEWATI</button>
      <img className="splash-art" src={spriteURL(egg, { phase: 'Telur' }, 300)} alt="Tamadien" />
      <h1>Tamadien</h1>
      <p>Telurnya Iman</p>
      <div className="loadbar">
        {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < seg ? 'on' : ''} />)}
      </div>
    </div>
  );
}
