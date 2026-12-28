import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Register lightweight offline-friendly service worker in production contexts
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Gracefully skip if running inside a restricted iframe or unsupported origin
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
