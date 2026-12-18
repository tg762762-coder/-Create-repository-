import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import QuestCard from '../components/QuestCard.jsx';
import { CATEGORIES, STATUSES, STATUS_LABEL, pi } from '../format.js';

export default function FeedPage({ boot, mode }) {
  const { user, quests, users, stats } = boot;
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('open');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const c = { open: 0, in_review: 0, completed: 0 };
    for (const q of quests) c[q.status] = (c[q.status] || 0) + 1;
    return c;
  }, [quests]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return quests
      .filter((q) => category === 'all' || q.category === category)
      .filter((q) => q.status === status)
      .filter(
        (q) =>
          !needle ||
          [q.title, q.description, q.region, q.language, q.requester]
            .join(' ')
            .toLowerCase()
            .includes(needle)
      )
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [quests, category, status, query]);

  const hasFilters = category !== 'all' || query.trim() !== '';
  const clearFilters = () => {
    setCategory('all');
    setQuery('');
  };

  return (
    <div className="page feed-page">
      {/* ── Hero greeting ─────────────────────────────────────────── */}
      <section className="hero">
        <span className="hero-ring hero-ring-a" />
        <span className="hero-ring hero-ring-b" />
        <div className="hero-top">
          <div>
            <p className="hero-eyebrow">
              <span className="hero-dot" />
              Micro quests · Pi Network
            </p>
            <h1 className="hero-title">
              Hi, <span>@{user.username}</span>
            </h1>
          </div>
          <span className="hero-kyc">
            <Icon name="shield" size={14} strokeWidth={2.4} /> KYC Verified
          </span>
        </div>
        <p className="hero-sub">
          Real Pioneers. Tiny π bounties. Local checks, translations, photos &amp; quick favours —
          worldwide.
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <strong>{stats.openQuests}</strong>
            <span>Open quests</span>
          </div>
          <i className="hero-div" />
          <div className="hero-stat">
            <strong>
              {pi(stats.escrowPi)} <small>π</small>
            </strong>
            <span>Locked in escrow</span>
          </div>
          <i className="hero-div" />
          <div className="hero-stat">
            <strong>{stats.countries}</strong>
            <span>Countries</span>
          </div>
        </div>
      </section>

      {/* ── Demo mode notice ──────────────────────────────────────── */}
      {mode === 'demo' && (
        <div className="demo-banner">
          <span className="demo-banner-icon">
            <Icon name="sparkles" size={16} strokeWidth={2.2} />
          </span>
          <div>
            <strong>Demo Pioneer Mode</strong>
            <p>
              You&apos;re exploring with a demo KYC-verified wallet. Open in Pi Browser to sign in
              with Pi and pay for real — every flow works the same.
            </p>
          </div>
        </div>
      )}

      {/* ── Search ────────────────────────────────────────────────── */}
      <div className="search-bar">
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search quests, places, languages…"
          aria-label="Search quests"
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
            <Icon name="x" size={14} />
          </button>
        )}
      </div>

      {/* ── Category filter chips ─────────────────────────────────── */}
      <div className="chip-scroll" role="tablist" aria-label="Quest categories">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          className={`chip chip-cat${category === 'all' ? ' active' : ''}`}
          onClick={() => setCategory('all')}
        >
          <Icon name="globe" size={14} /> All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id}
            className={`chip chip-cat cat-${c.id}${category === c.id ? ' active' : ''}`}
            onClick={() => setCategory(c.id)}
          >
            <Icon name={c.icon} size={14} /> {c.label}
          </button>
        ))}
      </div>

      {/* ── Status segmented control ──────────────────────────────── */}
      <div className="segmented" role="tablist" aria-label="Quest status">
        {STATUSES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={status === s.id}
            className={`seg-btn${status === s.id ? ' active' : ''}`}
            onClick={() => setStatus(s.id)}
          >
            {s.label}
            <span className="seg-count">{counts[s.id] || 0}</span>
          </button>
        ))}
      </div>

      {/* ── List ──────────────────────────────────────────────────── */}
      <div className="list-head">
        <h2>{STATUS_LABEL[status]} quests</h2>
        <span>
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="quest-list">
          {filtered.map((q) => (
            <QuestCard key={q.id} quest={q} requester={users[q.requester]} />
          ))}
        </div>
      ) : (
        <div className="empty-card">
          <span className="empty-icon">
            <Icon name="search" size={22} />
          </span>
          <h3>No quests match these filters</h3>
          <p>
            {status === 'open'
              ? 'Try another category or clear your search — or be the first to post one.'
              : `There are no ${STATUS_LABEL[status].toLowerCase()} quests right now.`}
          </p>
          <div className="empty-actions">
            {hasFilters && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                Clear filters
              </button>
            )}
            <Link to="/post" className="btn btn-primary">
              <Icon name="plus" size={16} /> Post a quest
            </Link>
          </div>
        </div>
      )}

      <footer className="feed-footer">
        <Link to="/privacy">
          <Icon name="shield" size={14} /> Privacy Policy
        </Link>
        <span>·</span>
        <span>Pi Local Quest v1.0</span>
      </footer>
      <p className="disclaimer">
        Independent Pi Network hackathon project — not affiliated with or endorsed by Pi Network.
      </p>
    </div>
  );
}
