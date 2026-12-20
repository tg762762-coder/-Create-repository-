import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import QuestCard from '../components/QuestCard.jsx';
import {
  CATEGORIES,
  KIND_TABS,
  QUEST_CATEGORIES,
  LISTING_CATEGORIES,
  STATUSES,
  STATUS_LABEL,
  kindMatches,
  pi,
} from '../format.js';

function categoriesFor(kindTab) {
  if (kindTab === 'all') return CATEGORIES;
  if (kindTab === 'quest') return QUEST_CATEGORIES;
  return LISTING_CATEGORIES.filter((c) => c.id === kindTab);
}

export default function FeedPage({ boot, mode }) {
  const { user, quests, users, stats } = boot;
  const [kindTab, setKindTab] = useState('all');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('open');
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();

  const baseFiltered = useMemo(() => {
    return quests
      .filter((q) => kindMatches(q, kindTab))
      .filter((q) => category === 'all' || q.category === category)
      .filter(
        (q) =>
          !needle ||
          [q.title, q.description, q.region, q.language, q.requester, q.buyer]
            .join(' ')
            .toLowerCase()
            .includes(needle)
      );
  }, [quests, kindTab, category, needle]);

  const counts = useMemo(() => {
    const c = { open: 0, in_review: 0, escrow_locked: 0, completed: 0 };
    for (const q of baseFiltered) c[q.status] = (c[q.status] || 0) + 1;
    return c;
  }, [baseFiltered]);

  const filtered = useMemo(
    () =>
      baseFiltered
        .filter((q) => q.status === status)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [baseFiltered, status]
  );

  const hasFilters = kindTab !== 'all' || category !== 'all' || query.trim() !== '';
  const clearFilters = () => {
    setKindTab('all');
    setCategory('all');
    setQuery('');
  };

  const selectKind = (id) => {
    setKindTab(id);
    setCategory('all');
  };

  const headingNoun =
    kindTab === 'quest'
      ? 'quests'
      : kindTab === 'used-item'
        ? 'used goods'
        : kindTab === 'skill-trade'
          ? 'skills'
          : 'quests & listings';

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
              Local quests · used goods · skills · Pi Network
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
          Real Pioneers. Tiny π bounties, pre-loved finds &amp; local skills — every deal
          protected by two-way Pi escrow, worldwide.
        </p>
        <div className="hero-stats">
          <div className="hero-stat">
            <strong>{stats.openQuests}</strong>
            <span>Open now</span>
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
          placeholder="Search quests, used goods, skills, places…"
          aria-label="Search Marketplace"
        />
        {query && (
          <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
            <Icon name="x" size={14} />
          </button>
        )}
      </div>

      {/* ── Type tabs: All · Quests & Help · Used Goods · Skills ─── */}
      <div className="kind-tabs" role="tablist" aria-label="Marketplace type">
        {KIND_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={kindTab === t.id}
            className={`kind-tab kind-${t.id}${kindTab === t.id ? ' active' : ''}`}
            onClick={() => selectKind(t.id)}
          >
            <Icon name={t.icon} size={14} strokeWidth={2.3} /> {t.label}
          </button>
        ))}
      </div>

      {/* ── Category filter chips ─────────────────────────────────── */}
      <div className="chip-scroll" role="tablist" aria-label="Categories">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          className={`chip chip-cat${category === 'all' ? ' active' : ''}`}
          onClick={() => setCategory('all')}
        >
          <Icon name="globe" size={14} /> All
        </button>
        {categoriesFor(kindTab).map((c) => (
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
      <div className="segmented seg-4" role="tablist" aria-label="Status">
        {STATUSES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={status === s.id}
            className={`seg-btn${status === s.id ? ' active' : ''}`}
            onClick={() => setStatus(s.id)}
          >
            <span>{s.label}</span>
            <span className="seg-count">{counts[s.id] || 0}</span>
          </button>
        ))}
      </div>

      {/* ── List ──────────────────────────────────────────────────── */}
      <div className="list-head">
        <h2>
          {STATUS_LABEL[status]} {headingNoun}
        </h2>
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
          <h3>No {headingNoun} match these filters</h3>
          <p>
            {status === 'open'
              ? 'Try another type or category, or clear your search — or be the first to post one.'
              : `There are no ${STATUS_LABEL[status].toLowerCase()} ${headingNoun} right now.`}
          </p>
          <div className="empty-actions">
            {hasFilters && (
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                Clear filters
              </button>
            )}
            <Link to="/post" className="btn btn-primary">
              <Icon name="plus" size={16} /> Post or list something
            </Link>
          </div>
        </div>
      )}

      <footer className="feed-footer">
        <Link to="/privacy">
          <Icon name="shield" size={14} /> Privacy Policy
        </Link>
        <span>·</span>
        <Link to="/terms">
          <Icon name="doc" size={14} /> Terms of Service
        </Link>
        <span>·</span>
        <Link to="/about">
          <Icon name="info" size={14} /> About
        </Link>
        <span>·</span>
        <span>Pi Local Quest v1.2</span>
      </footer>
      <p className="disclaimer">
        Independent Pi Network hackathon project — not affiliated with or endorsed by Pi Network.
      </p>
    </div>
  );
}
