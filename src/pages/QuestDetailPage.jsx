import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import Sheet from '../components/Sheet.jsx';
import { CatBadge, KycBadge, Stars, StatusPill, TrustScore } from '../components/Badges.jsx';
import { api } from '../api.js';
import { createPiPayment } from '../pi.js';
import { fmtDateTime, isListing, shortTx, timeAgo, timeLeft } from '../format.js';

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

  // Listing escrow: buy → confirm delivery → review.
  const [buyOpen, setBuyOpen] = useState(false);
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState(null);
  const [simPaying, setSimPaying] = useState(false);
  const [simConfirming, setSimConfirming] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState(null);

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
        <h2>Listing not found</h2>
        <p>It may have been removed, or the link is wrong.</p>
        <Link to="/" className="btn btn-primary">
          Back to Explore
        </Link>
      </div>
    );
  }

  const listing = isListing(quest);
  const requester = users[quest.requester] || { username: quest.requester };
  const buyer = quest.buyer ? users[quest.buyer] || { username: quest.buyer } : null;
  const submission = quest.submission;
  const performer = submission
    ? users[submission.performer] || { username: submission.performer }
    : null;
  const completion = quest.completion;
  const isRequester = quest.requester === user.username;
  const isPerformer = submission?.performer === user.username;
  const isBuyer = Boolean(quest.buyer) && quest.buyer === user.username;
  const reviews = Array.isArray(quest.reviews) ? quest.reviews : [];
  const myReview = reviews.find((r) => r.reviewer === user.username);

  // The other Pioneer in this completed transaction (the one being reviewed).
  const counterpart = listing
    ? isRequester
      ? quest.buyer
      : isBuyer
        ? quest.requester
        : null
    : isRequester
      ? submission?.performer
      : isPerformer
        ? quest.requester
        : null;
  const canReview =
    quest.status === 'completed' && Boolean(counterpart) && !myReview;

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

  // ── Listing escrow actions ──────────────────────────────────────────

  const handleReserveDemo = async () => {
    setBuying(true);
    setBuyError(null);
    try {
      await new Promise((r) => setTimeout(r, 900));
      await api.reserveQuest(quest.id, {
        buyer: user.username,
        payment: { mode: 'demo' },
      });
      await refresh();
      setBuyOpen(false);
      setBuying(false);
      notify(
        `Escrow locked! ${amt(quest.rewardPi)} π is held until you confirm you received the item or service.`
      );
    } catch (err) {
      setBuyError(err.message);
      setBuying(false);
    }
  };

  const handleReservePi = async () => {
    setBuying(true);
    setBuyError(null);
    try {
      await createPiPayment({
        amount: Number(quest.rewardPi),
        memo: `Pi Local Quest escrow: ${quest.title.slice(0, 60)}`,
        metadata: { kind: 'listing_escrow', questId: quest.id, category: quest.category },
        onReadyForServerApproval: async (paymentId) => {
          await api.piApprove(paymentId);
        },
        onReadyForServerCompletion: async (paymentId, txid) => {
          try {
            await api.reserveQuest(quest.id, {
              buyer: user.username,
              payment: { mode: 'pi', paymentId, txid },
            });
            await refresh();
            setBuyOpen(false);
            setBuying(false);
            notify(
              `Escrow locked! ${amt(quest.rewardPi)} π is held until you confirm you received the item or service.`
            );
          } catch (err) {
            setBuyError(err.message);
            setBuying(false);
          }
        },
        onCancel: () => {
          setBuying(false);
          setBuyError('Payment was cancelled in Pi Browser. Nothing was charged.');
        },
        onError: (err) => {
          setBuying(false);
          setBuyError(err?.message || 'Pi payment failed. Please try again.');
        },
      });
    } catch (err) {
      setBuying(false);
      setBuyError(err?.message || 'Could not start the Pi payment.');
    }
  };

  const handleConfirmDelivery = async () => {
    setConfirming(true);
    setConfirmError(null);
    try {
      const res = await api.confirmDelivery(quest.id, user.username);
      await refresh();
      setConfirmOpen(false);
      setConfirming(false);
      notify(
        `Released ${amt(res.netPi)} π to @${res.seller.username} · 5% platform fee ${amt(res.feePi)} π. Leave a review to build their trust score!`
      );
    } catch (err) {
      setConfirmError(err.message);
      setConfirming(false);
    }
  };

  const handleSimulatePurchase = async () => {
    setSimPaying(true);
    try {
      const res = await api.simulatePurchase(quest.id, user.username);
      await refresh();
      notify(
        `@${res.buyer.username} paid ${amt(quest.rewardPi)} π into Pi escrow — hand over the item or service, then confirm delivery to finish the demo.`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSimPaying(false);
    }
  };

  const handleSimulateConfirm = async () => {
    if (!quest.buyer) return;
    setSimConfirming(true);
    try {
      const res = await api.confirmDelivery(quest.id, quest.buyer);
      await refresh();
      notify(
        `Demo buyer @${quest.buyer} confirmed delivery — ${amt(res.netPi)} π released to @${res.seller.username}.`
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSimConfirming(false);
    }
  };

  const handleSubmitReview = async (ev) => {
    ev.preventDefault();
    if (reviewComment.trim().length < 3) {
      setReviewError('Write a short review comment (3+ characters).');
      return;
    }
    setReviewSubmitting(true);
    setReviewError(null);
    try {
      const res = await api.reviewQuest(quest.id, {
        reviewer: user.username,
        rating,
        comment: reviewComment.trim(),
      });
      await refresh();
      setReviewComment('');
      setReviewSubmitting(false);
      notify(
        `Verified review posted — @${res.reviewee.username} is now rated ${Number(res.reviewee.rating).toFixed(1)}★ · Trust ${res.reviewee.trustScore}/100.`
      );
    } catch (err) {
      setReviewError(err.message);
      setReviewSubmitting(false);
    }
  };

  const escrowLabel = listing
    ? quest.status === 'completed'
      ? 'Escrow released to seller'
      : quest.status === 'escrow_locked'
        ? 'Pi locked in escrow · awaiting confirmation'
        : 'Escrow protected · buyer pays into escrow'
    : quest.status === 'completed'
      ? 'Released to Pioneer'
      : quest.status === 'in_review'
        ? 'Held in escrow · awaiting your approval'
        : 'Held in escrow';

  const listingState =
    quest.status === 'completed' ? 'Sold' : quest.status === 'escrow_locked' ? 'Reserved' : 'Available';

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
          {listing && quest.status === 'open' && (
            <span className="escrow-flag on-hero">
              <Icon name="shield" size={11} strokeWidth={2.4} /> Pi Escrow
            </span>
          )}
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
            <span className="detail-reward-label">{listing ? 'price' : 'reward'}</span>
          </div>
          <div className="detail-reward-meta">
            <span>
              <Icon name={quest.status === 'completed' ? 'check' : 'lock'} size={13} strokeWidth={2.3} />
              {escrowLabel}
            </span>
            <span>
              <Icon name="clock" size={13} />{' '}
              {quest.status === 'completed'
                ? 'Completed'
                : listing && quest.status === 'escrow_locked'
                  ? 'Reserved — awaiting confirmation'
                  : timeLeft(quest.expiresAt)}
            </span>
          </div>
        </div>
      </section>

      {/* ── Description + facts ──────────────────────────────────── */}
      <section className="card detail-desc-card">
        <h2 className="card-title">
          {listing
            ? quest.category === 'used-item'
              ? 'About this item'
              : 'About this skill'
            : 'What the requester needs'}
        </h2>
        <p className="detail-desc">{quest.description}</p>
        <div className="facts-grid">
          <div className="fact">
            <span className="fact-icon">
              <Icon name="pin" size={15} />
            </span>
            <div>
              <small>{listing ? 'Pickup / meetup' : 'Location'}</small>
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
              <small>{listing ? 'Meetup / session' : 'Est. effort'}</small>
              <strong>~{quest.estimatedMinutes} min</strong>
            </div>
          </div>
          <div className="fact">
            <span className="fact-icon">
              <Icon name={listing ? 'tag' : 'globe'} size={15} />
            </span>
            <div>
              <small>{listing ? 'Status' : 'Deadline'}</small>
              <strong>
                {listing
                  ? listingState
                  : quest.status === 'completed'
                    ? 'Closed'
                    : timeLeft(quest.expiresAt)}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* ── Seller / Requester ───────────────────────────────────── */}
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
              {requester.ratingCount ? ` (${requester.ratingCount})` : ''}
            </span>
          </div>
          <span className="person-role">{listing ? 'Seller' : 'Requester'}</span>
        </div>
        <TrustScore value={requester.trustScore || 0} />
      </section>

      {/* ── Buyer (listings) ─────────────────────────────────────── */}
      {listing && buyer && (
        <section className="card person-card">
          <div className="person-top">
            <Avatar user={buyer} size={44} />
            <div className="person-info">
              <div className="person-name-row">
                <strong>@{buyer.username}</strong>
                {buyer.kycVerified && <KycBadge compact />}
              </div>
              <span className="person-meta">
                {buyer.country || 'Pi Network'} · {buyer.completedQuests ?? 0} quests done
                {buyer.rating ? ` · ★ ${Number(buyer.rating).toFixed(1)}` : ''}
                {buyer.ratingCount ? ` (${buyer.ratingCount})` : ''}
              </span>
            </div>
            <span className="person-role buyer">Buyer</span>
          </div>
          <TrustScore value={buyer.trustScore || 0} />
        </section>
      )}

      {/* ── LISTING · OPEN: buy with escrow (or demo helper for seller) ── */}
      {listing && quest.status === 'open' && (
        isRequester ? (
          <section className="card waiting-card">
            <span className="waiting-icon">
              <Icon name="tag" size={22} />
            </span>
            <h2>Your listing is live</h2>
            <p>
              When a Pioneer buys, their <strong>{amt(quest.rewardPi)} π</strong> is locked in Pi
              escrow. Hand over the item or deliver the service, then the buyer confirms delivery to
              release the Pi — minus the 5% platform fee — to your wallet.
            </p>
            {mode === 'demo' && (
              <>
                <button
                  type="button"
                  className="btn btn-soft btn-block"
                  onClick={handleSimulatePurchase}
                  disabled={simPaying}
                >
                  {simPaying ? (
                    <>
                      <span className="spinner dark" /> A demo buyer is paying…
                    </>
                  ) : (
                    <>
                      <Icon name="sparkles" size={15} /> Simulate Escrow Purchase
                    </>
                  )}
                </button>
                <p className="tiny-note">
                  Demo Pioneer Mode helper — a KYC-verified sample Pioneer pays{' '}
                  {amt(quest.rewardPi)} π into escrow so you can try the full listing → escrow →
                  confirm → review loop on your own.
                </p>
              </>
            )}
          </section>
        ) : (
          <section className="card buy-card">
            <div className="card-head">
              <span className="card-head-icon">
                <Icon name="shield" size={17} />
              </span>
              <div>
                <h2>Buy safely with Pi escrow</h2>
                <p>
                  Your π is held by Pi Local Quest and released to the seller only after you confirm
                  you received it.
                </p>
              </div>
            </div>
            <div className="breakdown">
              <div>
                <span>You pay into escrow</span>
                <strong>{amt(breakdown.reward)} π</strong>
              </div>
              <div>
                <span>Platform fee (5%) — deducted from the seller on release</span>
                <span>−{amt(breakdown.fee)} π</span>
              </div>
              <div className="total">
                <span>Seller receives when you confirm</span>
                <strong>{amt(breakdown.net)} π</strong>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-gold btn-lg btn-block"
              onClick={() => {
                setBuyError(null);
                setBuyOpen(true);
              }}
            >
              <Icon name="lock" size={17} strokeWidth={2.4} /> Buy with Pi Escrow ·{' '}
              {amt(breakdown.reward)} π
            </button>
            {mode === 'demo' && Number(user.balancePi || 0) < breakdown.reward && (
              <div className="form-error" role="alert">
                <Icon name="info" size={15} /> Your demo balance is {amt(user.balancePi)} π — this
                listing costs {amt(breakdown.reward)} π.
              </div>
            )}
            <p className="tiny-note">
              Escrow protects both sides: the seller hands over the item or skill knowing the Pi is
              already locked, and you release it only when you are satisfied.
            </p>
          </section>
        )
      )}

      {/* ── LISTING · ESCROW LOCKED: confirm delivery & release ──── */}
      {listing && quest.status === 'escrow_locked' && (
        <section className="card escrow-live-card">
          <div className="card-head">
            <span className="card-head-icon">
              <Icon name="lock" size={17} />
            </span>
            <div>
              <h2>Pi locked in escrow</h2>
              <p>
                @{quest.buyer} paid <strong>{amt(quest.rewardPi)} π</strong> into escrow{' '}
                {timeAgo(quest.escrow?.lockedAt || quest.escrowTx)}. The seller hands over the item
                or service; the Pi is released when the buyer confirms delivery.
              </p>
            </div>
          </div>
          <div className="breakdown">
            <div>
              <span>Held in escrow</span>
              <strong>{amt(breakdown.reward)} π</strong>
            </div>
            <div>
              <span>Platform fee (5%)</span>
              <span>−{amt(breakdown.fee)} π</span>
            </div>
            <div className="total">
              <span>Seller receives on confirmation</span>
              <strong>{amt(breakdown.net)} π</strong>
            </div>
            <div>
              <span>Escrow transaction</span>
              <code title={quest.escrowTx}>{shortTx(quest.escrowTx)}</code>
            </div>
          </div>
          {isBuyer ? (
            <button
              type="button"
              className="btn btn-gold btn-lg btn-block"
              onClick={() => {
                setConfirmError(null);
                setConfirmOpen(true);
              }}
            >
              <Icon name="check" size={17} strokeWidth={2.6} /> Confirm &amp; Release Pi
            </button>
          ) : isRequester && mode === 'demo' ? (
            <>
              <button
                type="button"
                className="btn btn-soft btn-block"
                onClick={handleSimulateConfirm}
                disabled={simConfirming}
              >
                {simConfirming ? (
                  <>
                    <span className="spinner dark" /> Confirming as @{quest.buyer}…
                  </>
                ) : (
                  <>
                    <Icon name="sparkles" size={15} /> Demo: simulate buyer confirmation
                  </>
                )}
              </button>
              <p className="tiny-note">
                Demo Pioneer Mode helper — the sample buyer confirms delivery so you can see the Pi
                settle to your wallet and try the review flow.
              </p>
            </>
          ) : (
            <div className="info-strip">
              <Icon name="info" size={16} />
              <span>
                {isRequester
                  ? `Waiting for @${quest.buyer} to confirm delivery and release ${amt(breakdown.net)} π to your wallet.`
                  : `Waiting for @${quest.buyer} to confirm delivery.`}
              </span>
            </div>
          )}
        </section>
      )}

      {/* ── QUEST · OPEN: submit proof (or waiting for requester) ── */}
      {!listing &&
        quest.status === 'open' &&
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

      {/* ── QUEST · IN REVIEW: show proof + approve ──────────────── */}
      {!listing && quest.status === 'in_review' && submission && (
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
          <h2>{listing ? 'Sale completed' : 'Quest completed'}</h2>
          <p>
            {listing
              ? `@${completion.confirmedBy || quest.buyer} confirmed delivery and released ${amt(
                  completion.netPi
                )} π to @${quest.requester}.`
              : `@${quest.requester} approved the proof and released the reward${
                  completion.netPi ? ` to @${submission?.performer}.` : '.'
                }`}
          </p>

          <div className="receipt-rows">
            <div>
              <span>Released to</span>
              <strong>@{listing ? quest.requester : submission?.performer || 'Pioneer'}</strong>
            </div>
            {listing && completion.confirmedBy && (
              <div>
                <span>Confirmed by</span>
                <strong>@{completion.confirmedBy}</strong>
              </div>
            )}
            <div>
              <span>{listing ? 'Price' : 'Reward'}</span>
              <strong>{amt(Number(completion.netPi || 0) + Number(completion.feePi || 0))} π</strong>
            </div>
            <div>
              <span>Platform fee (5%)</span>
              <span>−{amt(completion.feePi)} π</span>
            </div>
            <div className="total">
              <span>{listing ? 'Seller received' : 'Pioneer received'}</span>
              <strong>{amt(completion.netPi)} π</strong>
            </div>
            <div>
              <span>{listing ? 'Confirmed' : 'Approved'}</span>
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
            Explore more <Icon name="forward" size={15} />
          </Link>
        </section>
      )}

      {/* ── Verified escrow reviews (completed quests & sales) ───── */}
      {quest.status === 'completed' && (
        <section className="card reviews-card">
          <div className="card-head">
            <span className="card-head-icon gold">
              <Icon name="star" size={17} />
            </span>
            <div>
              <h2>Verified Escrow Reviews</h2>
              <p>Only the two Pioneers in this completed escrow transaction can leave a review.</p>
            </div>
          </div>

          {reviews.length > 0 && (
            <div className="review-list">
              {reviews.map((r) => (
                <article key={r.id} className="review-item">
                  <div className="review-top">
                    <Avatar user={users[r.reviewer] || { username: r.reviewer }} size={34} />
                    <div className="review-who">
                      <strong>
                        @{r.reviewer} <span className="review-arrow">→</span> @{r.reviewee}
                      </strong>
                      <span className="review-meta">
                        <span className="verified-tag">
                          <Icon name="shield" size={11} strokeWidth={2.4} /> Verified Escrow Review
                        </span>{' '}
                        · {timeAgo(r.createdAt)}
                      </span>
                    </div>
                    <Stars rating={r.rating} />
                  </div>
                  <p className="review-comment">{r.comment}</p>
                </article>
              ))}
            </div>
          )}

          {reviews.length === 0 && !canReview && (
            <p className="tiny-note">No reviews yet for this transaction.</p>
          )}

          {canReview && (
            <form className="review-form" onSubmit={handleSubmitReview}>
              <label htmlFor="review-comment">Review @{counterpart}</label>
              <div className="star-pick" role="radiogroup" aria-label="Rating out of 5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    className={`star-btn${n <= rating ? ' active' : ''}`}
                    onClick={() => setRating(n)}
                  >
                    <Icon name="star" size={22} strokeWidth={2} />
                  </button>
                ))}
                <span className="star-pick-val">{rating}.0 / 5</span>
              </div>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={600}
                value={reviewComment}
                onChange={(e) => {
                  setReviewComment(e.target.value);
                  if (reviewError) setReviewError(null);
                }}
                placeholder={
                  listing
                    ? 'How was the item or service, and how smooth was the handover?'
                    : 'How was the proof and communication from this Pioneer?'
                }
              />
              {reviewError && (
                <div className="form-error" role="alert">
                  <Icon name="info" size={15} /> {reviewError}
                </div>
              )}
              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={reviewSubmitting}
              >
                {reviewSubmitting ? (
                  <>
                    <span className="spinner" /> Posting review…
                  </>
                ) : (
                  <>
                    <Icon name="send" size={15} /> Post Verified Review
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      )}

      {quest.status !== 'completed' && (
        <div className="escrow-note">
          <Icon name="shield" size={16} />
          <span>
            {listing ? (
              <>
                <strong>Escrow protected.</strong> {amt(quest.rewardPi)} π is held by Pi Local Quest
                from the moment the buyer pays until they confirm delivery. A 5% platform fee is
                deducted from the sale on release.
              </>
            ) : (
              <>
                <strong>Escrow protected.</strong> {amt(quest.rewardPi)} π is held by Pi Local Quest
                until the requester approves the proof. A 5% platform fee is deducted from the reward
                on release.
              </>
            )}
          </span>
        </div>
      )}

      {/* ── Approve confirmation sheet (quests) ──────────────────── */}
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

      {/* ── Buy with Pi escrow sheet (listings) ──────────────────── */}
      <Sheet
        open={buyOpen && listing}
        onClose={() => !buying && setBuyOpen(false)}
        dismissable={!buying}
        title={mode === 'demo' ? 'Pi Escrow · Demo' : 'Pi Escrow Payment'}
        subtitle={
          mode === 'demo'
            ? 'Simulated Pi wallet sheet — no real Pi moves.'
            : 'Confirm the payment in the Pi Browser sheet.'
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={buying}
              onClick={() => setBuyOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-gold"
              disabled={buying}
              onClick={mode === 'demo' ? handleReserveDemo : handleReservePi}
            >
              {buying ? (
                <>
                  <span className="spinner" />
                  {mode === 'demo' ? 'Locking Pi in escrow…' : 'Opening Pi Browser…'}
                </>
              ) : (
                <>
                  <Icon name="lock" size={16} strokeWidth={2.4} />
                  {mode === 'demo'
                    ? `Confirm ${amt(breakdown.reward)} π into escrow`
                    : `Pay ${amt(breakdown.reward)} π with Pi`}
                </>
              )}
            </button>
          </>
        }
      >
        <div className="pay-amount">
          <span className="pay-pi">π</span>
          <strong>{amt(breakdown.reward)}</strong>
          <small>held in escrow</small>
        </div>
        <div className="pay-rows">
          <div>
            <span>Listing</span>
            <strong>{quest.title}</strong>
          </div>
          <div>
            <span>From</span>
            <strong>
              @{user.username} {mode === 'demo' ? '· demo wallet' : '· Pi Wallet'}
            </strong>
          </div>
          <div>
            <span>To</span>
            <strong>Pi Local Quest Escrow</strong>
          </div>
          <div>
            <span>Seller receives on confirmation</span>
            <strong>{amt(breakdown.net)} π (after 5% fee)</strong>
          </div>
          <div>
            <span>Balance after</span>
            <strong>
              {mode === 'demo'
                ? `${amt(Number(user.balancePi || 0) - breakdown.reward)} π`
                : 'Updated on Pi Network'}
            </strong>
          </div>
        </div>
        <div className="pay-note">
          <Icon name="shield" size={14} />{' '}
          {mode === 'demo'
            ? 'Demo Pioneer Mode simulates the Pi payment sheet. The π stays locked in escrow until you confirm delivery.'
            : 'Pi.createPayment() → server approval (/api/pi/approve) → you sign in Pi Browser → server completion → escrow locked.'}
        </div>
        {buyError && (
          <div className="form-error" role="alert">
            <Icon name="info" size={15} /> {buyError}
          </div>
        )}
      </Sheet>

      {/* ── Confirm delivery sheet (listings) ────────────────────── */}
      <Sheet
        open={confirmOpen && listing}
        onClose={() => !confirming && setConfirmOpen(false)}
        dismissable={!confirming}
        title="Confirm delivery & release Pi?"
        subtitle="Releasing sends the Pi to the seller. It cannot be reversed."
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={confirming}
              onClick={() => setConfirmOpen(false)}
            >
              Not yet
            </button>
            <button
              type="button"
              className="btn btn-gold"
              disabled={confirming}
              onClick={handleConfirmDelivery}
            >
              {confirming ? (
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
          <Avatar user={requester} size={36} />
          <div>
            <strong>@{requester.username}</strong>
            <span>
              {requester.kycVerified ? 'KYC Verified Pioneer' : 'Pioneer'} · Trust{' '}
              {requester.trustScore ?? '—'}
            </span>
          </div>
        </div>
        <div className="breakdown">
          <div>
            <span>Held in escrow</span>
            <strong>{amt(breakdown.reward)} π</strong>
          </div>
          <div>
            <span>Platform fee (5%)</span>
            <span>−{amt(breakdown.fee)} π</span>
          </div>
          <div className="total">
            <span>@{requester.username} receives</span>
            <strong>{amt(breakdown.net)} π</strong>
          </div>
        </div>
        <p className="sheet-small">
          Only confirm after you have received the item or service. The seller&apos;s balance and
          trust profile update instantly.
        </p>
        {confirmError && (
          <div className="form-error" role="alert">
            <Icon name="info" size={15} /> {confirmError}
          </div>
        )}
      </Sheet>
    </div>
  );
}
