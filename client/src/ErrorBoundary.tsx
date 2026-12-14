import { Component, type ErrorInfo, type ReactNode } from 'react';

// Layar gagal total: tanpa ini satu error di render membuat WebView putih
// dan anak tidak bisa apa-apa. Tombol muat ulang cukup, data lokal aman.
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { err: Error | null }
> {
  state = { err: null as Error | null };

  static getDerivedStateFromError(err: Error) {
    return { err };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    // simpan jejak terakhir supaya bisa dibaca dari Mode Orang Tua
    try {
      localStorage.setItem('tamadien_last_error', JSON.stringify({
        message: err.message, stack: (err.stack || '').slice(0, 800),
        component: String(info.componentStack || '').slice(0, 800), at: Date.now(),
      }));
    } catch { /* ignore */ }
  }

  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="page">
        <div className="card mt16">
          <h2>Ada gangguan kecil</h2>
          <p className="sub">Aplikasi perlu dimuat ulang. Data hewan, poin, dan tugasmu tetap aman.</p>
          <p className="sub mono mt8">{String(this.state.err.message || '').slice(0, 160)}</p>
          <button className="btn block mt12" onClick={() => location.reload()}>Muat ulang</button>
        </div>
      </div>
    );
  }
}
