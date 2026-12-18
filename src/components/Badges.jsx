import Icon from './Icon.jsx';
import { CATEGORY_MAP, STATUS_LABEL } from '../format.js';

export function KycBadge({ tier = 'KYC Verified', compact = false }) {
  return (
    <span className={`kyc-badge${compact ? ' compact' : ''}`} title="Identity verified through Pi Network KYC">
      <Icon name="shield" size={compact ? 12 : 13} strokeWidth={2.2} />
      {compact ? 'KYC' : tier}
    </span>
  );
}

export function CatBadge({ category }) {
  const cat = CATEGORY_MAP[category] || { label: 'Quest', icon: 'flag' };
  return (
    <span className={`cat-badge cat-${category}`}>
      <Icon name={cat.icon} size={13} strokeWidth={2.2} />
      {cat.label}
    </span>
  );
}

export function StatusPill({ status }) {
  return (
    <span className={`status-pill st-${status}`}>
      <span className="status-dot" />
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export function TrustScore({ value = 0, compact = false }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  if (compact) {
    return (
      <span className="trust-inline">
        <Icon name="trend" size={12} strokeWidth={2.2} /> Trust {v}
      </span>
    );
  }
  return (
    <div className="trust-block">
      <div className="trust-head">
        <span>Trust Score</span>
        <strong>{v}/100</strong>
      </div>
      <div className="trust-bar">
        <span style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export function Stars({ rating = 0, count }) {
  return (
    <span className="stars" aria-label={`Rated ${rating} out of 5`}>
      <Icon name="star" size={14} strokeWidth={2} />
      <strong>{Number(rating).toFixed(1)}</strong>
      {count !== undefined && <span className="muted">({count})</span>}
    </span>
  );
}
