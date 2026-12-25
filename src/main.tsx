import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@app/App';
import './index.css';

// Tier 1 Google Maps Platform quota & auth error interceptor (Demo Key safeguard)
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    origConsoleError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
  if ('serviceWorker' in navigator && !window.location.protocol.startsWith('capacitor')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    });
  }
}

/** A screen that crashes shows a way back instead of an empty page. */
class CrashScreen extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError() { return { crashed: true }; }
  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main role="alert" className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-extrabold">حدث خطأ في الصفحة<br />This page stopped working</h1>
        <button type="button" onClick={() => window.location.reload()} className="min-h-[48px] px-6 rounded-xl bg-[#0044FC] text-white font-bold">إعادة التحميل | Reload</button>
      </main>
    );
  }
}

createRoot(document.getElementById('root')!).render(<CrashScreen><App /></CrashScreen>);
