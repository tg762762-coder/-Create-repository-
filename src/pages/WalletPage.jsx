import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import { CatBadge, KycBadge, StatusPill } from '../components/Badges.jsx';
import { fmtDate, fmtDateTime, pi, shortTx, timeAgo } from '../format.js';

const amt = (n) => Number(n || 0).toFixed(2);

const TABS = [
  { id: 'posted', label: 'Posted' },
  { id: 'performed', label: 'Performed' },
  { id: 'history', label: 'History' },
];

function MiniQuest({ quest, tone, showAlert }) {
  const listing = quest.kind === 'listing';
  const shownAmount = listing ? quest.rewardPi : (quest.completion?.netPi ?? quest.rewardPi);
  return (
    <Link to={`/quest/${quest.id}`} className="mini-quest">
      <div className="mini-quest-top">
        <CatBadge category={quest.category} />
        <StatusPill status={quest.status} />
      </div>
      <h4>{quest.title}</h4>
      <div className="mini-quest-bottom">
        <span className="mini-quest-meta">
          <Icon name="clock" size={12} /> {timeAgo(quest.createdAt)} · {quest.region}
        </span>
        <span className={`mini-quest-reward ${tone || ''}`}>
          {tone === 'in' ? '+' : ''}
          {amt(shownAmount)} π
        </span>
      </div>
      {showAlert && quest.status === 'in_review' && (
        <span className="mini-quest-alert">
          <Icon name="badge" size={12} /> 1 proof awaiting your approval
        </span>
      )}
      {showAlert && quest.status === 'escrow_locked' && quest.buyer && (
        <span className="mini-quest-alert">
          <Icon name="lock" size={12} /> Pi locked in escrow by @{quest.buyer} — awaiting delivery
          confirmation
        </span>
      )}
    </Link>
  );
}

export default function WalletPage({ boot, mode }) {
  const { user, quests, ledger, config } = boot;
  const [tab, setTab] = useState('posted');

  const posted = useMemo(
    () =>
      quests
        .filter((q) => q.requester === user.username)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [quests, user.username]
  );
  const performed = useMemo(
    () =>
      quests
        .filter((q) => q.submission?.performer === user.username)
        .sort((a, b) => new Date(b.submittedAt || b.createdAt) - new Date(a.submittedAt || a.createdAt)),
    [quests, user.username]
  );
  const inEscrow = useMemo(
    () =>
      Math.round(
        Math.abs(
          ledger.filter((l) => l.status === 'escrow').reduce((sum, l) => sum + Number(l.amountPi), 0)
        ) * 100
      ) / 100,
    [ledger]
  );

  const counts = { posted: posted.length, performed: performed.length, history: ledger.length };

  return (
    <div className="page wallet-page">
      <div className="page-head compact">
        <h1>My Wallet</h1>
        <p>Your Pi balance, quests and escrow activity.</p>
      </div>

      {/* ── Profile + balance ────────────────────────────────────── */}
      <section className="wallet-hero">
        <div className="wallet-profile">
          <Avatar user={user} size={58} />
          <div className="wallet-id">
            <div className="wallet-name-row">
              <h2>@{user.username}</h2>
            </div>
            <div className="wallet-badges">
              <KycBadge tier='KYC Verified' />
              <span className="trust-chip">
                <Icon name="trend" size={12} strokeWidth={2.3} /> Trust {user.trustScore}
              </span>
            </div>
            <p className="wallet-meta">
              {user.country} · Joined {fmtDate(user.joinedAt)}
            </p>
          </div>
        </div>

        <div className="wallet-balance-card">
          <span className="wb-label">Available Pi balance</span>
          <div className="wb-amount">
            <span>π</span>
            <strong>{amt(user.balancePi)}</strong>
          </div>
          <div className="wb-rows">
            <div>
              <span className="wb-ico in">
                <Icon name="arrowDown" size={14} strokeWidth={2.4} />
              </span>
              <div>
                <small>Total earned</small>
                <strong>{amt(user.earnedPi)} π</strong>
              </div>
            </div>
            <div>
              <span className="wb-ico out">
                <Icon name="arrowUp" size={14} strokeWidth={2.4} />
              </span>
              <div>
                <small>Total spent</small>
                <strong>{amt(user.spentPi)} π</strong>
              </div>
            </div>
            <div>
              <span className="wb-ico hold">
                <Icon name="lock" size={13} strokeWidth={2.4} />
              </span>
              <div>
                <small>In escrow</small>
                <strong>{amt(inEscrow)} π</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="wallet-stats-grid">
          <div>
            <strong>{user.trustScore}</strong>
            <span>Trust score</span>
          </div>
          <div>
            <strong>{user.completedQuests}</strong>
            <span>Quests done</span>
          </div>
          <div>
            <strong>{user.postedQuests}</strong>
            <span>Quests posted</span>
          </div>
          <div>
            <strong>★ {user.rating ? Number(user.rating).toFixed(1) : '—'}</strong>
            <span>{user.ratingCount || 0} reviews</span>
          </div>
        </div>
      </section>

      {/* ── Tabs ─────────────────────────────────────────────────── */}
      <div className="segmented wallet-tabs" role="tablist" aria-label="Wallet sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`seg-btn${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            <span className="seg-count">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      {/* ── Posted quests ────────────────────────────────────────── */}
      {tab === 'posted' && (
        <div className="wallet-list">
          {posted.length > 0 ? (
            posted.map((q) => (
              <MiniQuest key={q.id} quest={q} showAlert />
            ))
          ) : (
            <div className="empty-card">
              <span className="empty-icon">
                <Icon name="flag" size={22} />
              </span>
              <h3>No quests posted yet</h3>
              <p>Post your first micro quest and let a KYC-verified Pioneer handle it.</p>
              <Link to="/post" className="btn btn-primary">
                <Icon name="plus" size={16} /> Post a quest
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── Performed quests ─────────────────────────────────────── */}
      {tab === 'performed' && (
        <div className="wallet-list">
          {performed.length > 0 ? (
            performed.map((q) => <MiniQuest key={q.id} quest={q} tone="in" />)
          ) : (
            <div className="empty-card">
              <span className="empty-icon">
                <Icon name="zap" size={22} />
              </span>
              <h3>No quests performed yet</h3>
              <p>Pick an open quest, submit proof and earn tiny Pi bounties.</p>
              <Link to="/" className="btn btn-primary">
                Explore open quests
              </Link>
            </div>
          )}
        </div>
      )}

      {/* ── Ledger history ───────────────────────────────────────── */}
      {tab === 'history' && (
        <div className="ledger-list">
          {ledger.length > 0 ? (
            ledger.map((l) => (
              <div key={l.id} className="ledger-item">
                <span className={`ledger-icon ${l.amountPi >= 0 ? 'plus' : 'minus'}`}>
                  <Icon
                    name={
                      l.type === 'earning' ? 'arrowDown' : l.type === 'purchase' ? 'tag' : 'lock'
                    }
                    size={16}
                    strokeWidth={2.3}
                  />
                </span>
                <div className="ledger-info">
                  {l.questId ? (
                    <Link to={`/quest/${l.questId}`} className="ledger-title">
                      {l.questTitle}
                    </Link>
                  ) : (
                    <strong className="ledger-title">{l.questTitle}</strong>
                  )}
                  <span className="ledger-note">{l.note}</span>
                  <small className="ledger-meta">
                    {fmtDateTime(l.createdAt)} · tx {shortTx(l.txid)}
                  </small>
                </div>
                <div className={`ledger-amount ${l.amountPi >= 0 ? 'plus' : 'minus'}`}>
                  <strong>
                    {l.amountPi >= 0 ? '+' : '−'}
                    {amt(Math.abs(l.amountPi))} π
                  </strong>
                  <span>{l.status === 'escrow' ? 'In escrow' : 'Released'}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-card">
              <span className="empty-icon">
                <Icon name="wallet" size={22} />
              </span>
              <h3>No wallet activity yet</h3>
              <p>Post or complete a quest to see escrow and earnings here.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Links ────────────────────────────────────────────────── */}
      <section className="card links-card">
        <Link to="/privacy" className="link-row">
          <span className="link-icon">
            <Icon name="shield" size={17} />
          </span>
          <div>
            <strong>Privacy Policy</strong>
            <small>How Pi Local Quest handles your data</small>
          </div>
          <Icon name="forward" size={16} />
        </Link>
        <Link to="/terms" className="link-row">
          <span className="link-icon">
            <Icon name="doc" size={17} />
          </span>
          <div>
            <strong>Terms of Service</strong>
            <small>Escrow, 5% fee and marketplace rules</small>
          </div>
          <Icon name="forward" size={16} />
        </Link>
        <Link to="/about" className="link-row">
          <span className="link-icon">
            <Icon name="info" size={17} />
          </span>
          <div>
            <strong>About &amp; How It Works</strong>
            <small>U2A escrow &amp; A2U settlement architecture</small>
          </div>
          <Icon name="forward" size={16} />
        </Link>
        <div className="link-row static">
          <span className="link-icon">
            <Icon name={mode === 'demo' ? 'sparkles' : 'globe'} size={17} />
          </span>
          <div>
            <strong>
              {mode === 'demo'
                ? 'Demo Pioneer Mode'
                : `Pi Browser · ${config?.sandbox ? 'Testnet' : 'Mainnet'}`}
            </strong>
            <small>
              {mode === 'demo'
                ? 'Wallet & payments are simulated in this preview'
                : 'Signed in with your Pi account'}
            </small>
          </div>
        </div>
      </section>

      <p className="disclaimer">
        Pi Local Quest · independent Pi Network hackathon project · not affiliated with Pi Network.
      </p>
    </div>
  );
}
