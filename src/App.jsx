import { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { api } from './api.js';
import { isPiBrowser, authenticatePi } from './pi.js';
import Header from './components/Header.jsx';
import BottomNav from './components/BottomNav.jsx';
import Icon from './components/Icon.jsx';
import FeedPage from './pages/FeedPage.jsx';
import PostQuestPage from './pages/PostQuestPage.jsx';
import QuestDetailPage from './pages/QuestDetailPage.jsx';
import WalletPage from './pages/WalletPage.jsx';
import PrivacyPage from './pages/PrivacyPage.jsx';
import TermsPage from './pages/TermsPage.jsx';
import AboutPage from './pages/AboutPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Splash() {
  return (
    <div className="splash">
      <img src="/logo.png" alt="Pi Local Quest" width="84" height="84" />
      <h1>
        <em>Pi</em> Local Quest
      </h1>
      <p>Loading quests near you…</p>
      <span className="splash-bar">
        <i />
      </span>
    </div>
  );
}

function FatalError({ message, onRetry }) {
  return (
    <div className="splash">
      <img src="/logo.png" alt="Pi Local Quest" width="84" height="84" />
      <h1>Connection lost</h1>
      <p>{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        <Icon name="refresh" size={16} /> Try again
      </button>
    </div>
  );
}

function NotFound() {
  return (
    <div className="page empty-page">
      <img src="/logo.png" alt="" width="64" height="64" />
      <h2>Page not found</h2>
      <p>That path doesn&apos;t exist on Pi Local Quest.</p>
      <Link to="/" className="btn btn-primary">
        Back to Explore
      </Link>
    </div>
  );
}

export default function App() {
  const [boot, setBoot] = useState(null);
  const [mode, setMode] = useState('demo');
  const [bootError, setBootError] = useState(null);
  const [toast, setToast] = useState(null);
  const usernameRef = useRef(null);
  const toastTimer = useRef(null);
  const bootFnRef = useRef(null);
  const aliveRef = useRef(true);

  const notify = useCallback((text, tone = 'success') => {
    setToast({ text, tone, id: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const refresh = useCallback(async (username) => {
    const name = username ?? usernameRef.current ?? undefined;
    const data = await api.getBootstrap(name);
    usernameRef.current = data.user.username;
    if (aliveRef.current) setBoot(data);
    return data;
  }, []);

  const bootstrap = useCallback(async () => {
    setBootError(null);
    try {
      if (isPiBrowser()) {
        try {
          const auth = await Promise.race([
            authenticatePi(async (incomplete) => {
              try {
                await api.piIncomplete(incomplete.identifier);
              } catch (err) {
                console.warn('[Pi] incomplete payment handling failed:', err?.message);
              }
            }),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Pi authentication timed out')), 45000)
            ),
          ]);
          const res = await api.piAuth(auth.accessToken, auth.user);
          await refresh(res.user.username);
          if (aliveRef.current) setMode('pi');
          return;
        } catch (err) {
          console.warn('[Pi] auth failed — falling back to Demo Pioneer Mode:', err?.message);
        }
      }
      await refresh();
      if (aliveRef.current) setMode('demo');
    } catch (err) {
      if (aliveRef.current) setBootError(err.message || 'Could not reach the server.');
    }
  }, [refresh]);

  useEffect(() => {
    aliveRef.current = true;
    bootFnRef.current = bootstrap;
    bootstrap();
    return () => {
      aliveRef.current = false;
      clearTimeout(toastTimer.current);
    };
  }, [bootstrap]);

  if (bootError) {
    return (
      <div className="page-backdrop">
        <div className="app-shell">
          <FatalError message={bootError} onRetry={() => bootFnRef.current?.()} />
        </div>
      </div>
    );
  }

  if (!boot) {
    return (
      <div className="page-backdrop">
        <div className="app-shell">
          <Splash />
        </div>
      </div>
    );
  }

  const { user, quests, users, ledger, stats, config } = boot;

  return (
    <div className="page-backdrop">
      <div className="app-shell">
        <ScrollToTop />
        <Header mode={mode} config={config} />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<FeedPage boot={boot} mode={mode} />} />
            <Route
              path="/post"
              element={<PostQuestPage boot={boot} mode={mode} refresh={refresh} notify={notify} />}
            />
            <Route
              path="/quest/:id"
              element={
                <QuestDetailPage boot={boot} mode={mode} refresh={refresh} notify={notify} />
              }
            />
            <Route path="/wallet" element={<WalletPage boot={boot} mode={mode} />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <BottomNav />

        {toast && (
          <div className={`toast toast-${toast.tone || 'success'}`} role="status" key={toast.id}>
            <Icon name={toast.tone === 'error' ? 'info' : 'check'} size={16} strokeWidth={2.4} />
            <span>{toast.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
