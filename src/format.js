// Shared display constants and formatting helpers.

export const CATEGORIES = [
  { id: 'local-check', kind: 'quest', label: 'Local Check', short: 'Visit & verify something on the ground', icon: 'pin' },
  { id: 'translation', kind: 'quest', label: 'Translation', short: 'Translate, proofread or localise text', icon: 'languages' },
  { id: 'photo', kind: 'quest', label: 'Photo', short: 'Snap a requested photo or video', icon: 'camera' },
  { id: 'quick-task', kind: 'quest', label: 'Quick Task', short: 'Small digital favour or call', icon: 'zap' },
  { id: 'used-item', kind: 'listing', label: 'Used Goods', short: 'Buy & sell pre-loved items nearby', icon: 'tag' },
  { id: 'skill-trade', kind: 'listing', label: 'Skill & Talent', short: 'Offer or book a local skill or help', icon: 'tools' },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const QUEST_CATEGORIES = CATEGORIES.filter((c) => c.kind === 'quest');
export const LISTING_CATEGORIES = CATEGORIES.filter((c) => c.kind === 'listing');

// Feed type tabs: All · Quests & Help · Used Goods · Skills.
export const KIND_TABS = [
  { id: 'all', label: 'All', icon: 'globe' },
  { id: 'quest', label: 'Quests & Help', icon: 'zap' },
  { id: 'used-item', label: 'Used Goods', icon: 'tag' },
  { id: 'skill-trade', label: 'Skills', icon: 'tools' },
];

export const STATUSES = [
  { id: 'open', label: 'Open' },
  { id: 'in_review', label: 'In Review' },
  { id: 'escrow_locked', label: 'Escrow Locked' },
  { id: 'completed', label: 'Completed' },
];

export const STATUS_LABEL = {
  open: 'Open',
  in_review: 'In Review',
  escrow_locked: 'Escrow Locked',
  completed: 'Completed',
};

export const catLabel = (id) => CATEGORY_MAP[id]?.label || 'Quest';

/** 'listing' for used goods / skill trades, 'quest' for micro bounties. */
export const kindOf = (item) =>
  item?.kind === 'listing' ||
  item?.category === 'used-item' ||
  item?.category === 'skill-trade'
    ? 'listing'
    : 'quest';

export const isListing = (item) => kindOf(item) === 'listing';

/** Does an item belong to the selected feed type tab? */
export const kindMatches = (item, tab) => {
  if (!tab || tab === 'all') return true;
  if (tab === 'quest' || tab === 'listing') return kindOf(item) === tab;
  return item.category === tab;
};

export function pi(n) {
  const num = Number(n || 0);
  return num.toFixed(2);
}

export function formatPi(n) {
  const num = Number(n || 0);
  // Drop trailing zeros for whole numbers in narrative text, keep 2 decimals otherwise.
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/0$/, '');
}

export function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 0) return 'just now';
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function timeLeft(iso) {
  if (!iso) return '';
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const h = Math.floor(diff / 3600000);
  if (h < 1) {
    const m = Math.max(1, Math.floor(diff / 60000));
    return `${m}m left`;
  }
  if (h < 24) return `${h}h left`;
  return `${Math.floor(h / 24)}d ${h % 24}h left`;
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function shortTx(txid) {
  if (!txid) return '—';
  const s = String(txid);
  return s.length > 22 ? `${s.slice(0, 12)}…${s.slice(-6)}` : s;
}

export function initials(name) {
  const base = String(name || '?').split(/[._\s@-]+/).filter(Boolean);
  if (base.length === 0) return '?';
  if (base.length === 1) return base[0].slice(0, 2).toUpperCase();
  return (base[0][0] + base[1][0]).toUpperCase();
}
