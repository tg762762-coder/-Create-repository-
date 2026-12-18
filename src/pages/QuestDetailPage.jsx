import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import Sheet from '../components/Sheet.jsx';
import { CatBadge, KycBadge, StatusPill, TrustScore } from '../components/Badges.jsx';
import { api } from '../api.js';
import { fmtDateTime, shortTx, timeAgo, timeLeft } from '../format.js';

const amt = (n) => Number(n || 0).toFixed(2);

export default function QuestDetailPage({ boot, mode, refresh, notify }) {
  const { id } = useParams();
  const { user, quests, users, config } = boot;

  // ── hooks (must run on every render, before any early return) ──────
  const [proofText, setProofText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [proofError, setProofError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef(null);

  const [approveOpen, setApproveOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState(null);

  const [simulating, setSimulating] = useState(false);

  const quest = quests.find((q) => q.id === id);
  const feeRate = config?.feeRate ?? 0.05;

  const breakdown = useMemo(() => {
    const reward = Number(quest?.rewardPi || 0);
    const fee = Math.round(reward * feeRate * 100) / 100;
    const net = Math.round((reward - fee) * 100) / 100;
    return { reward, fee, net };
  }, [quest?.rewardPi, feeRate]);

  if (!quest) {
    return (
      <div className="page empty-page">
        <span className="empty-icon">
          <Icon name="search" size={22} />
        </span>
        <h2>Quest not found</h2>
        <p>It may have been removed, or the link is wrong.</p>
        <Link to="/" className="btn btn-primary">
          Back to Explore
        </Link>
      </div>
    );
  }

  const requester = users[quest.requester] || { username: quest.requester };
  const submission = quest.submission;
  const performer = submission ? users[submission.performer] || { username: submission.performer } : null;
  const completion = quest.completion;
  const isRequester = quest.requester === user.username;
  const isPerformer = submission?.performer === user.username;

  const imageUrlPreview = /^(https?:\/\/|\/uploads\/)[^\s]+$/i.test(imageUrl.trim())
    ? imageUrl.trim()
    : null;
  const previewSrc = imageDataUrl || imageUrlPreview;

  /* ── actions ─────────────────────────────────────────────────────── */

  const clearImage = () => {
    setImageDataUrl(null);
    setImageUrl('');
    setImageName('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFile = (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProofError('Please choose an image file (PNG, JPG, WEBP or GIF).');
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      setProofError('Image is too large — max 3.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result));
      setImageName(file.name);
      setImageUrl('');
      setProofError(null);
    };
    reader.onerror = () => setProofError('Could not read that image. Try another file.');
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async (ev) => {
    ev.preventDefault();
    if (proofText.trim().length < 15) {
      setProofError('Proof text must be at least 15 characters — tell the requester what you found.');
      return;
    }
    setSubmitting(true);
    setProofError(null);
    try {
      await api.submitProof(quest.id, {
        performer: user.username,
        proofText: proofText.trim(),
        imageDataUrl: imageDataUrl || undefined,
        imageUrl: !imageDataUrl && imageUrlPreview ? imageUrlPreview : undefined,
      });
      await refresh();
      setProofText('');
      clearImage();
      notify('Proof submitted! The requester will review it and release the Pi.');
    } catch (err) {
      setProofError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    setApproving(true);
    setApproveError(null);
    try {
      const res = await api.approveQuest(quest.id, user.username);
      await refresh();
      setApproveOpen(false);
      setApproving(false);
      notify(
        `Released ${amt(res.netPi)} π to @${res.performer.username} · 5% platform fee ${amt(res.feePi)} π`
      );
    } catch (err) {
      setApproveError(err.message);
      setApproving(false);
    }
  };

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await api.simulateSubmission(quest.id, user.username);
      await refresh();
      notify('A demo Pioneer submitted proof — review it and approve to release the Pi.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSimulating(false);
    }
  };

  const escrowLabel =
    quest.status === 'completed'
      ? 'Released to Pioneer'
      : quest.status === 'in_review'
        ? 'Held in escrow · awaiting your approval'
        : 'Held in escrow';

  return (
    <div className="page detail-page">
      <div className="detail-topbar">
        <Link to="/" className="back-link">
          <Icon name="back" size={16} /> Explore
        </Link>
        <span className="detail-stamp">
          <Icon name="clock" size={12} /> Posted {timeAgo(quest.createdAt)}
        </span>
      </div>

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className={`detail-hero dh-${quest.category}`}>
        <div className="detail-badges">
          <CatBadge category={quest.category} />
          <StatusPill status={quest.status} />
          {quest.urgent && quest.status === 'open' && (
            <span className="urgent-flag">
              <Icon name="zap" size={11} strokeWidth={2.4} /> Urgent
            </span>
          )}
        </div>
        <h1>{quest.title}</h1>
        <div className="detail-reward-row">
          <div className="detail-reward">
            <span className="detail-pi">π</span>
            <strong>{amt(quest.rewardPi)}</strong>
            <span className="detail-reward-label">reward</span>
          </div>
          <div className="detail-reward-meta">
            <span>
              <Icon name={quest.status === 'completed' ? 'check' : 'lock'} size={13} strokeWidth={2.3} />
              {escrowLabel}
            </span>
            <span>
              <Icon name="clock" size={13} />{' '}
              {quest.status === 'completed' ? 'Completed' : timeLeft(quest.expiresAt)}
            </span>
          </div>
        </div>
      </section>

      {/* ── Description + facts ──────────────────────────────────── */}
      <section className="card detail-desc-card">
        <h2 className="card-title">What the requester needs</h2>
        <p className="detail-desc">{quest.description}</p>
        <div className="facts-grid">
          <div className="fact">
            <span className="fact-icon">
              <Icon name="pin" size={15} />
            </span>
            <div>
              <small>Location</small>
              <strong>{quest.region}</strong>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <Icon name="languages" size={15} />
            </span>
            <div>
              <small>Language</small>
              <strong>{quest.language}</strong>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <Icon name="clock" size={15} />
            </span>
            <div>
              <small>Est. effort</small>
              <strong>~{quest.estimatedMinutes} min</strong>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <Icon name="globe" size={15} />
            </span>
            <div>
              <small>Deadline</small>
              <strong>{quest.status === 'completed' ? 'Closed' : timeLeft(quest.expiresAt)}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* ── Requester ────────────────────────────────────────────── */}
      <section className="card person-card">
        <div className="person-top">
          <Avatar user={requester} size={44} />
          <div className="person-info">
            <div className="person-name-row">
              <strong>@{requester.username}</strong>
              {requester.kycVerified && <KycBadge compact />}
            </div>
            <span className="person-meta">
              {requester.country || 'Pi Network'} · {requester.completedQuests ?? 0} quests done
              {requester.rating ? ` · ★ ${Number(requester.rating).toFixed(1)}` : ''}
            </span>
          </div>
          <span className="person-role">Requester</span>
        </div>
        <TrustScore value={requester.trustScore || 0} />
      </section>

      {/* ── OPEN: submit proof (or waiting for requester) ────────── */}
      {quest.status === 'open' &&
        (isRequester ? (
          <section className="card waiting-card">
            <span className="waiting-icon">
              <Icon name="clock" size={22} />
            </span>
            <h2>Waiting for a Pioneer to submit proof</h2>
            <p>
              Your <strong>{amt(quest.rewardPi)} π</strong> is locked in escrow. When someone
              submits proof, you&apos;ll review it here and press <strong>Approve &amp; Release</strong>.
            </p>
            {mode === 'demo' && (
              <>
                <button
                  type="button"
                  className="btn btn-soft btn-block"
                  onClick={handleSimulate}
                  disabled={simulating}
                >
                  {simulating ? (
                    <>
                      <span className="spinner dark" /> A demo Pioneer is on the way…
                    </>
                  ) : (
                    <>
                      <Icon name="sparkles" size={15} /> Demo: simulate a Pioneer submission
                    </>
                  )}
                </button>
                <p className="tiny-note">
                  Demo Pioneer Mode helper — a KYC-verified sample Pioneer submits proof so one
                  person can try the full post → approve → release loop.
                </p>
              </>
            )}
          </section>
        ) : (
          <section className="card proof-form-card">
            <div className="card-head">
              <span className="card-head-icon">
                <Icon name="send" size={17} />
              </span>
              <div>
                <h2>Submit Proof</h2>
                <p>Answer everything the requester asked. Clear text + a photo gets approved fastest.</p>
              </div>
            </div>

            <form onSubmit={handleSubmitProof}>
              <div className="field">
                <label htmlFor="proof-text">Your result / proof</label>
                <textarea
                  id="proof-text"
                  rows={5}
                  value={proofText}
                  maxLength={2000}
                  onChange={(e) => {
                    setProofText(e.target.value);
                    if (proofError) setProofError(null);
                  }}
                  placeholder="What did you find? Where were you, what time, and what did you confirm?"
                />
                <div className="field-foot">
                  <span className="field-error" />
                  <span className="counter">{proofText.length}/2000</span>
                </div>
              </div>

              <div className="field">
                <label>Photo proof (optional)</label>
                {previewSrc ? (
                  <div className="proof-preview">
                    <img
                      src={previewSrc}
                      alt="Proof preview"
                      onError={(e) => {
                        e.currentTarget.style.visibility = 'hidden';
                      }}
                    />
                    <div className="proof-preview-side">
                      <span className="proof-file-name">
                        <Icon name="image" size={14} /> {imageName || imageUrlPreview || 'Image URL'}
                      </span>
                      <button type="button" className="link-btn danger" onClick={clearImage}>
                        Remove image
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="upload-row">
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => fileRef.current?.click()}
                    >
                      <Icon name="upload" size={15} /> Upload photo
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="visually-hidden"
                      onChange={handleFile}
                      aria-label="Upload proof photo"
                    />
                    <span className="or-sep">or</span>
                    <input
                      type="url"
                      className="url-input"
                      value={imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        setImageDataUrl(null);
                        setImageName('');
                      }}
                      placeholder="Paste an image URL"
                      aria-label="Image URL"
                    />
                  </div>
                )}
                <p className="tiny-note">PNG, JPG, WEBP or GIF · up to 3.5 MB · or a public image link.</p>
              </div>

              {proofError && (
                <div className="form-error" role="alert">
                  <Icon name="info" size={15} /> {proofError}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-block"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <span className="spinner" /> Submitting proof…
                  </>
                ) : (
                  <>
                    <Icon name="send" size={16} /> Submit Proof
                  </>
                )}
              </button>
            </form>
          </section>
        ))}

      {/* ── IN REVIEW: show proof + approve ──────────────────────── */}
      {quest.status === 'in_review' && submission && (
        <>
          <section className="card submission-card">
            <div className="card-head">
              <span className="card-head-icon gold">
                <Icon name="badge" size={17} />
              </span>
              <div>
                <h2>Proof submitted</h2>
                <p>
                  {timeAgo(submission.submittedAt)} ·{' '}
                  {isRequester
                    ? 'review it and release the Pi if it answers your quest'
                    : `waiting for @${quest.requester} to review`}
                </p>
              </div>
            </div>

            <div className="submitter-row">
              <Avatar user={performer} size={40} />
              <div className="person-info">
                <div className="person-name-row">
                  <strong>@{submission.performer}</strong>
                  {performer?.kycVerified && <KycBadge compact />}
                </div>
                <span className="person-meta">
                  {performer?.country || 'Pi Network'} · Trust {performer?.trustScore ?? '—'} ·{' '}
                  {performer?.completedQuests ?? 0} quests done
                </span>
              </div>
              <span className="person-role performer">Pioneer</span>
            </div>

            <div className="proof-text">
              <p>{submission.proofText}</p>
            </div>

            {submission.imageUrl && (
              <figure className="proof-image">
                <img src={submission.imageUrl} alt="Submitted proof" loading="lazy" />
                <figcaption>
                  <Icon name="image" size={13} /> Attached proof · submitted{' '}
                  {fmtDateTime(submission.submittedAt)}
                </figcaption>
              </figure>
            )}
          </section>

          {isRequester ? (
            <section className="card approve-card">
              <h2>Review &amp; release payment</h2>
              <p>
                If the proof answers your quest, approve it to release the Pi to{' '}
                <strong>@{submission.performer}</strong>. Releasing cannot be undone.
              </p>
              <div className="breakdown">
                <div>
                  <span>Reward held in escrow</span>
                  <strong>{amt(breakdown.reward)} π</strong>
                </div>
                <div>
                  <span>Platform fee (5%)</span>
                  <span>−{amt(breakdown.fee)} π</span>
                </div>
                <div className="total">
                  <span>Pioneer receives</span>
                  <strong>{amt(breakdown.net)} π</strong>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-gold btn-lg btn-block"
                onClick={() => {
                  setApproveError(null);
                  setApproveOpen(true);
                }}
              >
                <Icon name="check" size={17} strokeWidth={2.6} /> Approve &amp; Release{' '}
                {amt(breakdown.net)} π
              </button>
            </section>
          ) : (
            <div className="info-strip">
              <Icon name="info" size={16} />
              <span>
                {isPerformer
                  ? `Your proof is in review. @${quest.requester} will approve it and release ${amt(breakdown.net)} π to your wallet.`
                  : `Waiting for @${quest.requester} to review this proof and release the Pi.`}
              </span>
            </div>
          )}
        </>
      )}

      {/* ── COMPLETED: receipt ───────────────────────────────────── */}
      {quest.status === 'completed' && completion && (
        <section className="card receipt-card">
          <div className="receipt-badge">
            <Icon name="check" size={28} strokeWidth={2.8} />
          </div>
          <h2>Quest completed</h2>
          <p>
            @{quest.requester} approved the proof and released the reward
            {completion.netPi ? ` to @${submission?.performer}.` : '.'}
          </p>

          <div className="receipt-rows">
            <div>
              <span>Released to</span>
              <strong>@{submission?.performer || 'Pioneer'}</strong>
            </div>
            <div>
              <span>Reward</span>
              <strong>{amt(completion.netPi + completion.feePi)} π</strong>
            </div>
            <div>
              <span>Platform fee (5%)</span>
              <span>−{amt(completion.feePi)} π</span>
            </div>
            <div className="total">
              <span>Pioneer received</span>
              <strong>{amt(completion.netPi)} π</strong>
            </div>
            <div>
              <span>Approved</span>
              <span>{fmtDateTime(completion.approvedAt)}</span>
            </div>
            <div>
              <span>Transaction</span>
              <code title={completion.txid}>{shortTx(completion.txid)}</code>
            </div>
            {completion.paymentId && (
              <div>
                <span>Escrow payment</span>
                <code title={completion.paymentId}>{shortTx(completion.paymentId)}</code>
              </div>
            )}
          </div>

          {submission && (
            <div className="approved-proof">
              <h3>Approved proof</h3>
              <p>{submission.proofText}</p>
              {submission.imageUrl && (
                <figure className="proof-image">
                  <img src={submission.imageUrl} alt="Approved proof" loading="lazy" />
                </figure>
              )}
            </div>
          )}

          <Link to="/" className="btn btn-primary btn-block">
            Explore more quests <Icon name="forward" size={15} />
          </Link>
        </section>
      )}

      {quest.status !== 'completed' && (
        <div className="escrow-note">
          <Icon name="shield" size={16} />
          <span>
            <strong>Escrow protected.</strong> {amt(quest.rewardPi)} π is held by Pi Local Quest
            until the requester approves the proof. A 5% platform fee is deducted from the reward
            on release.
          </span>
        </div>
      )}

      {/* ── Approve confirmation sheet ───────────────────────────── */}
      <Sheet
        open={approveOpen}
        onClose={() => !approving && setApproveOpen(false)}
        dismissable={!approving}
        title="Approve & release Pi?"
        subtitle="Releasing sends the reward to the Pioneer. It cannot be reversed."
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={approving}
              onClick={() => setApproveOpen(false)}
            >
              Not yet
            </button>
            <button type="button" className="btn btn-gold" disabled={approving} onClick={handleApprove}>
              {approving ? (
                <>
                  <span className="spinner" /> Releasing Pi…
                </>
              ) : (
                <>
                  <Icon name="check" size={16} strokeWidth={2.6} /> Release {amt(breakdown.net)} π
                </>
              )}
            </button>
          </>
        }
      >
        <div className="approve-quest-title">{quest.title}</div>
        <div className="approve-pioneer">
          <Avatar user={performer} size={36} />
          <div>
            <strong>@{submission?.performer}</strong>
            <span>
              {performer?.kycVerified ? 'KYC Verified Pioneer' : 'Pioneer'} · Trust{' '}
              {performer?.trustScore ?? '—'}
            </span>
          </div>
        </div>
        <div className="breakdown">
          <div>
            <span>Reward in escrow</span>
            <strong>{amt(breakdown.reward)} π</strong>
          </div>
          <div>
            <span>Platform fee (5%)</span>
            <span>−{amt(breakdown.fee)} π</span>
          </div>
          <div className="total">
            <span>@{submission?.performer} receives</span>
            <strong>{amt(breakdown.net)} π</strong>
          </div>
        </div>
        <p className="sheet-small">
          By approving you confirm the proof fulfils the quest. The Pioneer&apos;s balance and
          completed-quest count update instantly.
        </p>
        {approveError && (
          <div className="form-error" role="alert">
            <Icon name="info" size={15} /> {approveError}
          </div>
        )}
      </Sheet>
    </div>
  );
}
