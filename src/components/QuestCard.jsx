import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import Avatar from './Avatar.jsx';
import { CatBadge, StatusPill } from './Badges.jsx';
import { isListing, pi, timeAgo } from '../format.js';

export default function QuestCard({ quest, requester }) {
  const user = requester || {};
  const listing = isListing(quest);

  return (
    <Link to={`/quest/${quest.id}`} className="quest-card">
      <div className="qc-top">
        <CatBadge category={quest.category} />
        <div className="qc-top-right">
          {listing && quest.status === 'open' && (
            <span className="escrow-flag">
              <Icon name="shield" size={11} strokeWidth={2.4} /> Escrow
            </span>
          )}
          {quest.urgent && quest.status === 'open' && (
            <span className="urgent-flag">
              <Icon name="zap" size={11} strokeWidth={2.4} /> Urgent
            </span>
          )}
          <StatusPill status={quest.status} />
        </div>
      </div>

      <h3 className="qc-title">{quest.title}</h3>
      <p className="qc-desc">{quest.description}</p>

      <div className="qc-tags">
        <span className="qc-tag">
          <Icon name="pin" size={13} /> {quest.region}
        </span>
        <span className="qc-tag">
          <Icon name="languages" size={13} /> {quest.language}
        </span>
        <span className="qc-tag">
          <Icon name="clock" size={13} />{' '}
          {listing ? `Meetup ~${quest.estimatedMinutes} min` : `~${quest.estimatedMinutes} min`}
        </span>
      </div>

      {listing && quest.status === 'escrow_locked' && quest.buyer && (
        <div className="qc-buyer">
          <Icon name="lock" size={12} strokeWidth={2.4} />
          Pi escrow locked by @{quest.buyer} — awaiting delivery confirmation
        </div>
      )}

      <div className="qc-bottom">
        <div className="qc-user">
          <Avatar name={quest.requester} user={user} size={30} />
          <div className="qc-user-text">
            <strong>@{quest.requester}</strong>
            <span className="qc-user-meta">
              {user.kycVerified && (
                <span className="mini-kyc">
                  <Icon name="shield" size={11} strokeWidth={2.4} /> KYC
                </span>
              )}
              <span>Trust {user.trustScore ?? '—'}</span>
              <span>· {timeAgo(quest.createdAt)}</span>
            </span>
          </div>
        </div>
        <div className="qc-reward">
          <span className="qc-reward-label">{listing ? 'Price' : 'Reward'}</span>
          <span className="qc-reward-val">
            <b>π</b>
            {pi(quest.rewardPi)}
          </span>
        </div>
      </div>
    </Link>
  );
}
