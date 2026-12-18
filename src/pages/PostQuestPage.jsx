import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import Sheet from '../components/Sheet.jsx';
import { api } from '../api.js';
import { createPiPayment } from '../pi.js';
import { CATEGORIES, pi } from '../format.js';

const TIME_OPTIONS = [5, 10, 15, 30, 60];
const QUICK_REWARDS = [0.5, 1, 2, 5];

const amt = (n) => Number(n || 0).toFixed(2);

export default function PostQuestPage({ boot, mode, refresh, notify }) {
  const { user, config } = boot;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'local-check',
    region: '',
    language: '',
    reward: '1',
    minutes: 15,
  });
  const [errors, setErrors] = useState({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const rewardNum = useMemo(() => Math.round((Number(form.reward) || 0) * 100) / 100, [form.reward]);
  const feeNum = useMemo(
    () => Math.round(rewardNum * (config?.feeRate ?? 0.05) * 100) / 100,
    [rewardNum, config]
  );
  const netNum = useMemo(() => Math.round((rewardNum - feeNum) * 100) / 100, [rewardNum, feeNum]);
  const balanceAfter = useMemo(
    () => Math.round((Number(user.balancePi || 0) - rewardNum) * 100) / 100,
    [user.balancePi, rewardNum]
  );

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 6) e.title = 'Give your quest a clear title (6+ characters).';
    if (form.description.trim().length < 20)
      e.description = 'Describe exactly what you need (20+ characters).';
    if (!CATEGORIES.some((c) => c.id === form.category)) e.category = 'Pick a category.';
    if (form.region.trim().length < 2) e.region = 'Add a city or region.';
    if (!Number.isFinite(rewardNum) || rewardNum < 0.2 || rewardNum > 20)
      e.reward = 'Reward must be between 0.20 and 20 π.';
    else if (mode === 'demo' && rewardNum > Number(user.balancePi))
      e.reward = `Your demo balance is ${amt(user.balancePi)} π — lower the reward.`;
    return e;
  };

  const payload = () => ({
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    region: form.region.trim(),
    language: form.language.trim() || 'Any language',
    rewardPi: rewardNum,
    estimatedMinutes: Number(form.minutes),
    requester: user.username,
  });

  const handleSubmit = (ev) => {
    ev?.preventDefault?.();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) {
      document.querySelector('.field-error:not(:empty)')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }
    setPayError(null);
    setSheetOpen(true);
  };

  const finishPost = async (payment) => {
    const res = await api.createQuest({ ...payload(), payment });
    await refresh();
    setSheetOpen(false);
    setPaying(false);
    notify(`Quest posted! ${amt(res.quest.rewardPi)} π is locked in escrow.`);
    navigate(`/quest/${res.quest.id}`);
  };

  // Demo Pioneer Mode: simulate the native Pi payment sheet locally.
  const confirmDemoPayment = async () => {
    setPaying(true);
    setPayError(null);
    try {
      await new Promise((r) => setTimeout(r, 1100));
      await finishPost({ mode: 'demo' });
    } catch (err) {
      setPayError(err.message);
      setPaying(false);
    }
  };

  // Pi Browser: real Pi.createPayment() with the server approval/completion handshake.
  const confirmPiPayment = async () => {
    setPaying(true);
    setPayError(null);
    try {
      await createPiPayment({
        amount: rewardNum,
        memo: `Pi Local Quest escrow: ${form.title.trim().slice(0, 60)}`,
        metadata: { kind: 'quest_escrow', category: form.category, region: form.region.trim() },
        onReadyForServerApproval: async (paymentId) => {
          await api.piApprove(paymentId);
        },
        onReadyForServerCompletion: async (paymentId, txid) => {
          try {
            await finishPost({ mode: 'pi', paymentId, txid });
          } catch (err) {
            setPayError(err.message);
            setPaying(false);
          }
        },
        onCancel: () => {
          setPaying(false);
          setPayError('Payment was cancelled in Pi Browser. Nothing was charged.');
        },
        onError: (err) => {
          setPaying(false);
          setPayError(err?.message || 'Pi payment failed. Please try again.');
        },
      });
    } catch (err) {
      setPaying(false);
      setPayError(err?.message || 'Could not start the Pi payment.');
    }
  };

  const sliderValue = Math.min(20, Math.max(0.2, Number(form.reward) || 0.2));
  const canAfford = mode !== 'demo' || rewardNum <= Number(user.balancePi);

  return (
    <div className="page post-page">
      <div className="page-head">
        <Link to="/" className="back-link">
          <Icon name="back" size={16} /> Explore
        </Link>
        <h1>Post a Quest</h1>
        <p>Lock your π reward in escrow. It&apos;s released only when you approve the proof.</p>
      </div>

      <div className="steps-strip" aria-label="How escrow works">
        <div className="step">
          <span>1</span>
          <p>
            <strong>Lock π</strong> in escrow
          </p>
        </div>
        <Icon name="forward" size={14} className="step-arrow" />
        <div className="step">
          <span>2</span>
          <p>
            <strong>Pioneer</strong> submits proof
          </p>
        </div>
        <Icon name="forward" size={14} className="step-arrow" />
        <div className="step">
          <span>3</span>
          <p>
            <strong>You approve</strong> &amp; release
          </p>
        </div>
      </div>

      <form className="form-card" onSubmit={handleSubmit} noValidate>
        {/* Title */}
        <div className="field">
          <label htmlFor="q-title">Quest title</label>
          <input
            id="q-title"
            type="text"
            className={errors.title ? 'invalid' : ''}
            value={form.title}
            maxLength={90}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Check if the Saturday market is open"
          />
          <div className="field-foot">
            <span className="field-error">{errors.title}</span>
            <span className="counter">{form.title.length}/90</span>
          </div>
        </div>

        {/* Description */}
        <div className="field">
          <label htmlFor="q-desc">What exactly do you need?</label>
          <textarea
            id="q-desc"
            rows={5}
            className={errors.description ? 'invalid' : ''}
            value={form.description}
            maxLength={1200}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Be specific: where, when, what to check, and what proof you want (text, photo, receipt…)."
          />
          <div className="field-foot">
            <span className="field-error">{errors.description}</span>
            <span className="counter">{form.description.length}/1200</span>
          </div>
        </div>

        {/* Category */}
        <div className="field">
          <label>Category</label>
          <div className="cat-grid" role="radiogroup" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={form.category === c.id}
                className={`cat-option cat-${c.id}${form.category === c.id ? ' active' : ''}`}
                onClick={() => set('category', c.id)}
              >
                <span className="cat-option-icon">
                  <Icon name={c.icon} size={18} />
                </span>
                <span className="cat-option-text">
                  <strong>{c.label}</strong>
                  <small>{c.short}</small>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Region + language */}
        <div className="field-row">
          <div className="field">
            <label htmlFor="q-region">Region / city</label>
            <input
              id="q-region"
              type="text"
              className={errors.region ? 'invalid' : ''}
              value={form.region}
              maxLength={60}
              onChange={(e) => set('region', e.target.value)}
              placeholder="Seoul, South Korea"
            />
            <div className="field-foot">
              <span className="field-error">{errors.region}</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="q-lang">Language</label>
            <input
              id="q-lang"
              type="text"
              value={form.language}
              maxLength={60}
              onChange={(e) => set('language', e.target.value)}
              placeholder="Korean → English"
            />
            <div className="field-foot">
              <span className="counter">optional</span>
            </div>
          </div>
        </div>

        {/* Reward */}
        <div className="field">
          <label htmlFor="q-reward">Reward in Pi</label>
          <div className="reward-row">
            <div className={`reward-input${errors.reward ? ' invalid' : ''}`}>
              <span>π</span>
              <input
                id="q-reward"
                type="number"
                inputMode="decimal"
                min="0.2"
                max="20"
                step="0.1"
                value={form.reward}
                onChange={(e) => set('reward', e.target.value)}
              />
            </div>
            <div className="reward-quick">
              {QUICK_REWARDS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`quick-chip${Number(form.reward) === v ? ' active' : ''}`}
                  onClick={() => set('reward', String(v))}
                >
                  {v} π
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            className="reward-slider"
            min="0.2"
            max="20"
            step="0.1"
            value={sliderValue}
            onChange={(e) => set('reward', e.target.value)}
            aria-label="Reward amount slider"
          />
          <div className="range-labels">
            <span>0.2 π</span>
            <span>Micro bounty</span>
            <span>20 π</span>
          </div>
          <div className="field-foot">
            <span className="field-error">{errors.reward}</span>
            <span className="counter">0.2 – 20 π</span>
          </div>
        </div>

        {/* Estimated effort */}
        <div className="field">
          <label>Estimated effort</label>
          <div className="chip-row">
            {TIME_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                className={`chip chip-time${Number(form.minutes) === m ? ' active' : ''}`}
                onClick={() => set('minutes', m)}
              >
                <Icon name="clock" size={13} /> {m >= 60 ? '1 hr' : `${m} min`}
              </button>
            ))}
          </div>
        </div>
      </form>

      {/* Escrow summary */}
      <section className="escrow-card">
        <div className="escrow-head">
          <span className="escrow-icon">
            <Icon name="lock" size={16} strokeWidth={2.2} />
          </span>
          <div>
            <strong>Escrow summary</strong>
            <p>Release happens only when you press “Approve &amp; Release”.</p>
          </div>
        </div>
        <div className="sum-row">
          <span>Reward locked in escrow</span>
          <strong>{amt(rewardNum)} π</strong>
        </div>
        <div className="sum-row">
          <span>Platform fee (5%) — deducted from the Pioneer on release</span>
          <span>−{amt(feeNum)} π</span>
        </div>
        <div className="sum-row">
          <span>Pioneer receives on approval</span>
          <span className="green">{amt(netNum)} π</span>
        </div>
        <div className="sum-row total">
          <span>You pay today</span>
          <strong>{amt(rewardNum)} π</strong>
        </div>
        <div className={`sum-balance${!canAfford ? ' over' : ''}`}>
          <Icon name="wallet" size={14} />
          {mode === 'demo'
            ? `Demo balance ${amt(user.balancePi)} π → ${amt(balanceAfter)} π after posting`
            : 'Paid from your Pi wallet in Pi Browser — real Pi, same escrow rules'}
        </div>
      </section>

      <button type="button" className="btn btn-primary btn-lg btn-block" onClick={handleSubmit}>
        <Icon name="lock" size={16} strokeWidth={2.4} /> Continue to Pi Payment · {amt(rewardNum)} π
      </button>
      <p className="secure-note">
        <Icon name="shield" size={13} /> Your Pi is held by Pi Local Quest escrow until you approve
        the submitted proof. 5% platform fee applies on release.
      </p>

      {/* Payment sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => !paying && setSheetOpen(false)}
        dismissable={!paying}
        title={mode === 'demo' ? 'Pi Payment · Demo' : 'Pi Payment'}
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
              disabled={paying}
              onClick={() => setSheetOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-gold"
              disabled={paying}
              onClick={mode === 'demo' ? confirmDemoPayment : confirmPiPayment}
            >
              {paying ? (
                <>
                  <span className="spinner" />
                  {mode === 'demo' ? 'Processing on Pi…' : 'Opening Pi Browser…'}
                </>
              ) : (
                <>
                  <Icon name="lock" size={16} strokeWidth={2.4} />
                  {mode === 'demo' ? `Confirm ${amt(rewardNum)} π` : `Pay ${amt(rewardNum)} π with Pi`}
                </>
              )}
            </button>
          </>
        }
      >
        <div className="pay-amount">
          <span className="pay-pi">π</span>
          <strong>{amt(rewardNum)}</strong>
          <small>locked in escrow</small>
        </div>
        <div className="pay-rows">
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
            <span>Memo</span>
            <strong>{form.title.trim() || 'Quest escrow'}</strong>
          </div>
          <div>
            <span>Network fee</span>
            <strong>{mode === 'demo' ? '0.00 π (demo)' : 'Shown in Pi Browser'}</strong>
          </div>
          <div>
            <span>Balance after</span>
            <strong>
              {mode === 'demo' ? `${amt(balanceAfter)} π` : 'Updated on Pi Network'}
            </strong>
          </div>
        </div>
        {mode === 'demo' ? (
          <div className="pay-note">
            <Icon name="sparkles" size={14} />
            Demo Pioneer Mode simulates the native Pi Browser payment sheet. With PI_API_KEY set,
            this button calls Pi.createPayment() and opens the real Pi wallet sheet.
          </div>
        ) : (
          <div className="pay-note">
            <Icon name="shield" size={14} />
            Pi.createPayment() → server approval (/api/pi/approve) → you sign in Pi Browser →
            server completion (/api/pi/complete).
          </div>
        )}
        {payError && (
          <div className="form-error" role="alert">
            <Icon name="info" size={15} /> {payError}
          </div>
        )}
      </Sheet>
    </div>
  );
}
