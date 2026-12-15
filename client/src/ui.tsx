import React, { createContext, useContext } from 'react';
import { iconURL, furnitureURL } from './pixel';

export const Ctx = createContext<any>(null);
export const useApp = () => useContext(Ctx) as any;

export function Pxi({ k, size = 18, color, second }: { k: string; size?: number; color?: string; second?: string }) {
  return (
    <img
      src={iconURL(k, color || '#9db8ac', second || '#35c79c')}
      alt=""
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      draggable={false}
    />
  );
}

export function Furn({ k, size = 44, style }: { k: string; size?: number; style?: React.CSSProperties }) {
  return <img src={furnitureURL(k, 64)} alt="" className="room-item" style={{ width: size, height: size, ...style }} draggable={false} />;
}

export function Modal({ title, children, onClose, actions }: { title?: string; children: React.ReactNode; onClose?: () => void; actions?: React.ReactNode }) {
  React.useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <div className="modal" role="dialog" aria-modal="true">
        {onClose && (
          <button className="modal-x" aria-label="Tutup" onClick={onClose}>×</button>
        )}
        {title && <h3>{title}</h3>}
        {children}
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function StatBar({ k, label, value }: { k: string; label: string; value: number }) {
  return (
    <div className={`statbar ${k}`}>
      <span>{label}</span>
      <span className="track"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></span>
      <b>{Math.round(value)}</b>
    </div>
  );
}

export function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label?: string }) {
  return (
    <button className={`switch ${on ? 'on' : ''}`} onClick={onClick} aria-label={label} aria-pressed={on} type="button">
      <i />
    </button>
  );
}

export function Empty({ text, icon = 'egg' }: { text: string; icon?: string }) {
  return (
    <div className="empty">
      <Pxi k={icon} size={46} />
      <div>{text}</div>
    </div>
  );
}

export function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div className="section-title"><span>{title}</span>{right}</div>
      {children}
    </>
  );
}

export const fmtTime = (ts: number) => {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
export const fmtDate = (ts: number) => {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};
export const rupiah = (n: number) => n.toLocaleString('id-ID');
