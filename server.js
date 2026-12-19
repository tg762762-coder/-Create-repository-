// Pi Local Quest — Express API + static server.
// JSON-file persistence keeps the MVP zero-dependency on the storage side
// while still surviving restarts. Swap in SQLite/Postgres later if needed.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  SEED_VERSION,
  DEMO_USERNAME,
  PLATFORM_FEE_RATE,
  buildSeed,
  writeSeedAssets,
} from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env if present (Node >= 20.12 built-in, no dotenv dependency).
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  /* no .env file — fine */
}

const PORT = Number(process.env.PORT || 3000);
const PI_API_KEY = String(process.env.PI_API_KEY || '').trim();
const PI_SANDBOX = String(process.env.PI_SANDBOX ?? 'true').toLowerCase() !== 'false';
const PI_API_BASE = 'https://api.minepi.com/v2';
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DIST_DIR = path.join(__dirname, 'dist');

const QUEST_CATEGORIES = ['local-check', 'translation', 'photo', 'quick-task'];
const LISTING_CATEGORIES = ['used-item', 'skill-trade'];
const CATEGORIES = [...QUEST_CATEGORIES, ...LISTING_CATEGORIES];
const STATUSES = ['open', 'in_review', 'escrow_locked', 'completed'];
const MIN_REWARD = 0.2;
const MAX_REWARD = 20;

// A listing (used goods / skill trade) is sold through buyer-funded Pi escrow;
// a quest (micro bounty) is funded by the requester up front.
const kindOf = (quest) =>
  quest?.kind === 'listing' || LISTING_CATEGORIES.includes(quest?.category) ? 'listing' : 'quest';

/* ────────────────────────────── helpers ────────────────────────────── */

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const newId = (prefix) => `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
const nowIso = () => new Date().toISOString();
const clone = (v) => JSON.parse(JSON.stringify(v));

function ensureData() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  let needsSeed = true;
  if (fs.existsSync(DB_FILE)) {
    try {
      const existing = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (existing?.meta?.version === SEED_VERSION) needsSeed = false;
    } catch {
      needsSeed = true;
    }
  }
  if (needsSeed) {
    const seed = buildSeed();
    writeDb(seed);
    console.log('[pi-local-quest] Seeded fresh demo database →', DB_FILE);
  }
  writeSeedAssets(UPLOAD_DIR);
}

function readDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    console.error('[pi-local-quest] Failed to read db, reseeding:', err.message);
    const seed = buildSeed();
    writeDb(seed);
    return seed;
  }
}

function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

function publicUser(u) {
  if (!u) return null;
  const { isDemo, ...rest } = u;
  return rest;
}

function publicUsers(db) {
  const out = {};
  for (const [name, u] of Object.entries(db.users)) out[name] = publicUser(u);
  return out;
}

function buildStats(db) {
  const open = db.quests.filter((q) => q.status === 'open');
  const inReview = db.quests.filter((q) => q.status === 'in_review');
  const escrowLocked = db.quests.filter((q) => q.status === 'escrow_locked');
  const completed = db.quests.filter((q) => q.status === 'completed');
  // Pi is locked while a quest awaits proof/approval, or while a listing is
  // bought and awaits delivery confirmation.
  const locked = db.quests.filter(
    (q) =>
      (kindOf(q) === 'quest' && (q.status === 'open' || q.status === 'in_review')) ||
      (kindOf(q) === 'listing' && q.status === 'escrow_locked')
  );
  const escrowPi = round2(
    locked.reduce((sum, q) => sum + Number(q.rewardPi || 0), 0)
  );
  const countries = new Set(
    db.quests.map((q) => (q.region || '').split(',').pop().trim()).filter(Boolean)
  );
  return {
    openQuests: open.length,
    openListings: open.filter((q) => kindOf(q) === 'listing').length,
    inReviewQuests: inReview.length,
    escrowLocked: escrowLocked.length,
    completedQuests: completed.length,
    totalQuests: db.quests.length,
    escrowPi,
    countries: countries.size,
    pioneers: Object.keys(db.users).length,
  };
}

function fail(res, status, error) {
  return res.status(status).json({ error });
}

/* ──────────────────────────── quest helpers ─────────────────────────── */

function sanitizeStr(v, max = 200) {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function sanitizeMultiline(v, max = 1500) {
  return String(v ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function saveProofImage(questId, dataUrl) {
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/.exec(
    String(dataUrl || '')
  );
  if (!match) throw new Error('Unsupported image format. Use PNG, JPG, WEBP or GIF.');
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buf = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (buf.length > 4 * 1024 * 1024) throw new Error('Image is too large (max 4 MB).');
  if (buf.length < 16) throw new Error('Image file looks empty.');
  const filename = `${sanitizeStr(questId, 40).replace(/[^a-z0-9_-]/gi, '')}-${Date.now()}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);
  return `/uploads/${filename}`;
}

/* ───────────────────────────── pi api proxy ─────────────────────────── */

async function piRequest(pathname, { method = 'GET', body } = {}) {
  const res = await fetch(`${PI_API_BASE}${pathname}`, {
    method,
    headers: {
      Authorization: `Key ${PI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

/* ───────────────────────────────── app ──────────────────────────────── */

ensureData();
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

// Simple request log for API calls during development.
app.use('/api', (req, _res, next) => {
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[api] ${req.method} ${req.originalUrl}`);
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pi-local-quest',
    piConfigured: Boolean(PI_API_KEY),
    sandbox: PI_SANDBOX,
    time: nowIso(),
  });
});

// Everything the SPA needs on first paint.
app.get('/api/bootstrap', (req, res) => {
  const db = readDb();
  const requested = sanitizeStr(req.query.username, 40);
  const username = requested && db.users[requested] ? requested : DEMO_USERNAME;
  const user = db.users[username];
  res.json({
    user,
    quests: db.quests,
    users: publicUsers(db),
    ledger: db.ledger
      .filter((l) => l.username === username)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    stats: buildStats(db),
    config: {
      feeRate: PLATFORM_FEE_RATE,
      piConfigured: Boolean(PI_API_KEY),
      sandbox: PI_SANDBOX,
      demoUser: DEMO_USERNAME,
    },
    serverTime: nowIso(),
  });
});

app.get('/api/quests', (req, res) => {
  const db = readDb();
  const { category, status, q, kind } = req.query;
  let list = db.quests;
  if (category && category !== 'all') list = list.filter((x) => x.category === category);
  if (kind && kind !== 'all') {
    if (kind === 'quest' || kind === 'listing') list = list.filter((x) => kindOf(x) === kind);
    else list = list.filter((x) => x.category === kind);
  }
  if (status && status !== 'all') list = list.filter((x) => x.status === status);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter((x) =>
      [x.title, x.description, x.region, x.language, x.requester, x.buyer]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  }
  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ quests: list, users: publicUsers(db) });
});

app.get('/api/quests/:id', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  res.json({ quest, users: publicUsers(db) });
});

// Post a new quest. In Demo mode the escrow is taken from the demo balance;
// in Pi mode the client has already completed Pi.createPayment and sends the
// paymentId/txid, so the reward is backed by real Pi from the Pioneer wallet.
app.post('/api/quests', (req, res) => {
  const db = readDb();
  const b = req.body || {};
  const requesterName = sanitizeStr(b.requester, 40) || DEMO_USERNAME;
  const requester = db.users[requesterName];
  if (!requester) return fail(res, 404, 'Requester account not found.');

  const title = sanitizeStr(b.title, 90);
  const description = sanitizeMultiline(b.description, 1200);
  const category = sanitizeStr(b.category, 30);
  const isListingCat = LISTING_CATEGORIES.includes(category);
  const kind = isListingCat ? 'listing' : b.kind === 'listing' ? 'listing' : 'quest';
  if (b.kind === 'quest' && isListingCat)
    return fail(
      res,
      400,
      'Used Goods and Skill & Talent are listing categories — pick a quest category or list it as an item/skill.'
    );
  const region = sanitizeStr(b.region, 60);
  const language = sanitizeStr(b.language, 60) || 'Any language';
  const rewardPi = round2(b.rewardPi);
  const estimatedMinutes = Math.round(Number(b.estimatedMinutes));

  if (title.length < 6) return fail(res, 400, 'Title must be at least 6 characters.');
  if (description.length < 20)
    return fail(res, 400, 'Description must be at least 20 characters.');
  if (kind === 'listing' && !LISTING_CATEGORIES.includes(category))
    return fail(res, 400, 'Choose a valid listing category.');
  if (kind === 'quest' && !QUEST_CATEGORIES.includes(category))
    return fail(res, 400, 'Choose a valid category.');
  if (region.length < 2) return fail(res, 400, 'Please add a region or city.');
  if (!Number.isFinite(rewardPi) || rewardPi < MIN_REWARD || rewardPi > MAX_REWARD)
    return fail(
      res,
      400,
      `${kind === 'listing' ? 'Price' : 'Reward'} must be between ${MIN_REWARD} and ${MAX_REWARD} π.`
    );
  if (!Number.isFinite(estimatedMinutes) || estimatedMinutes < 5 || estimatedMinutes > 240)
    return fail(res, 400, 'Estimated time must be between 5 and 240 minutes.');

  const created = nowIso();

  // Listings are free to publish — no Pi moves until a buyer reserves the
  // listing and pays into escrow (POST /api/quests/:id/reserve).
  if (kind === 'listing') {
    requester.postedQuests = Number(requester.postedQuests || 0) + 1;
    const listing = {
      id: `q-${crypto.randomBytes(4).toString('hex')}`,
      kind: 'listing',
      title,
      description,
      category,
      region,
      language,
      rewardPi,
      estimatedMinutes,
      status: 'open',
      requester: requesterName,
      createdAt: created,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      urgent: false,
      views: 0,
      escrow: null,
      buyer: null,
      escrowTx: null,
      submission: null,
      completion: null,
      reviews: [],
    };
    db.quests.unshift(listing);
    writeDb(db);
    return res.status(201).json({ quest: listing, user: publicUser(requester) });
  }

  const payment = b.payment && typeof b.payment === 'object' ? b.payment : {};
  const payMode = payment.mode === 'pi' ? 'pi' : 'demo';

  if (payMode === 'demo') {
    if (requester.balancePi < rewardPi) {
      return fail(
        res,
        400,
        `Not enough demo balance (${requester.balancePi.toFixed(2)} π). Lower the reward or switch to Pi Browser for a real Pi payment.`
      );
    }
    requester.balancePi = round2(requester.balancePi - rewardPi);
  }

  requester.postedQuests = Number(requester.postedQuests || 0) + 1;

  const quest = {
    id: `q-${crypto.randomBytes(4).toString('hex')}`,
    kind: 'quest',
    title,
    description,
    category,
    region,
    language,
    rewardPi,
    estimatedMinutes,
    status: 'open',
    requester: requesterName,
    createdAt: created,
    expiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    urgent: false,
    views: 0,
    escrow: {
      mode: payMode,
      paymentId: sanitizeStr(payment.paymentId, 80) || newId('demo-pay'),
      txid: sanitizeStr(payment.txid, 80) || newId('demo-tx'),
    },
    buyer: null,
    escrowTx: null,
    submission: null,
    completion: null,
    reviews: [],
  };
  db.quests.unshift(quest);

  db.ledger.push({
    id: newId('l'),
    username: requesterName,
    type: 'escrow',
    direction: 'out',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: -rewardPi,
    status: 'escrow',
    txid: quest.escrow.txid,
    note: 'Locked in escrow — released when you approve the proof',
    createdAt: created,
  });

  if (payMode === 'pi') {
    db.payments.push({
      id: quest.escrow.paymentId,
      kind: 'quest_escrow',
      username: requesterName,
      questId: quest.id,
      amountPi: rewardPi,
      txid: quest.escrow.txid,
      createdAt: created,
    });
  }

  writeDb(db);
  res.status(201).json({ quest, user: publicUser(requester) });
});

// Performer submits proof (text + optional image URL / uploaded image).
app.post('/api/quests/:id/submit', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (quest.status !== 'open')
    return fail(res, 409, 'This quest is no longer accepting submissions.');
  if (kindOf(quest) === 'listing')
    return fail(
      res,
      400,
      'Listings are bought through Pi escrow — proof submission is only for quests.'
    );

  const b = req.body || {};
  const performerName = sanitizeStr(b.performer, 40);
  const performer = db.users[performerName];
  if (!performer) return fail(res, 404, 'Performer account not found.');
  if (performerName === quest.requester)
    return fail(res, 400, 'You cannot submit proof for your own quest.');
  if (!performer.kycVerified)
    return fail(res, 403, 'Only KYC-verified Pioneers can submit proof.');

  const proofText = sanitizeMultiline(b.proofText, 2000);
  if (proofText.length < 15)
    return fail(res, 400, 'Proof text must be at least 15 characters.');

  let imageUrl = null;
  try {
    if (b.imageDataUrl) {
      imageUrl = saveProofImage(quest.id, b.imageDataUrl);
    } else if (b.imageUrl) {
      const url = sanitizeStr(b.imageUrl, 500);
      if (!/^(https?:\/\/|\/uploads\/)[^\s]+$/i.test(url))
        return fail(res, 400, 'Image URL must start with http(s):// or be an uploaded file.');
      imageUrl = url;
    }
  } catch (err) {
    return fail(res, 400, err.message);
  }

  quest.submission = {
    performer: performerName,
    proofText,
    imageUrl,
    submittedAt: nowIso(),
  };
  quest.status = 'in_review';
  writeDb(db);
  res.json({ quest, users: publicUsers(db) });
});

// Requester approves the proof → reward is released to the performer minus
// the 5% platform fee. Performer balance + completed count are updated.
app.post('/api/quests/:id/approve', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (quest.status !== 'in_review' || !quest.submission)
    return fail(res, 409, 'This quest has no proof waiting for approval.');

  const actor = sanitizeStr(req.body?.actor, 40);
  if (actor !== quest.requester)
    return fail(res, 403, 'Only the quest requester can approve and release Pi.');

  const performer = db.users[quest.submission.performer];
  if (!performer) return fail(res, 404, 'Performer account not found.');

  const rewardPi = round2(quest.rewardPi);
  const feePi = round2(rewardPi * PLATFORM_FEE_RATE);
  const netPi = round2(rewardPi - feePi);
  const approvedAt = nowIso();
  const txid = newId('demo_tx');

  performer.balancePi = round2(Number(performer.balancePi || 0) + netPi);
  performer.earnedPi = round2(Number(performer.earnedPi || 0) + netPi);
  performer.completedQuests = Number(performer.completedQuests || 0) + 1;

  quest.status = 'completed';
  quest.completion = {
    approvedAt,
    feePi,
    netPi,
    txid,
    paymentId: quest.escrow?.paymentId || null,
  };

  db.ledger.push({
    id: newId('l'),
    username: performer.username,
    type: 'earning',
    direction: 'in',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: netPi,
    grossPi: rewardPi,
    feePi,
    status: 'completed',
    txid,
    note: `Approved by @${quest.requester} · 5% platform fee (${feePi.toFixed(2)} π)`,
    createdAt: approvedAt,
  });

  writeDb(db);
  res.json({
    quest,
    feePi,
    netPi,
    performer: publicUser(performer),
    users: publicUsers(db),
  });
});

// Demo Pioneer Mode helper: lets the requester simulate a KYC-verified
// Pioneer submitting proof on an open quest, so the full
// post → submit → approve → release loop can be experienced by one person.
app.post('/api/quests/:id/simulate-submission', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (kindOf(quest) === 'listing')
    return fail(res, 400, 'Listings are bought through Pi escrow, not proof submissions.');
  if (quest.status !== 'open') return fail(res, 409, 'Quest is not open.');
  const actor = sanitizeStr(req.body?.actor, 40);
  if (actor !== quest.requester)
    return fail(res, 403, 'Only the requester can simulate a submission for this quest.');

  const candidates = Object.values(db.users).filter(
    (u) => u.username !== quest.requester && u.kycVerified && !u.isDemo
  );
  const performer = candidates[crypto.randomInt(0, candidates.length)];

  const samples = {
    'local-check':
      'Checked this in person just now. Everything the requester asked is confirmed — I took a photo of the spot and noted the current details. Happy to double-check anything else before the deadline.',
    translation:
      'Done — here is the natural, localised English version with short glosses for anything culture-specific. I kept the tone friendly and readable for international readers.',
    photo:
      'Photo taken from the requested spot. Clear view, good lighting, horizon level. Timestamp and location are noted below the image.',
    'quick-task':
      'Completed — I visited in person and asked every question on the list. Quick answers: yes, they offer it; a few days of notice is needed; ask for the manager at the counter. Proof photo attached.',
  };

  quest.submission = {
    performer: performer.username,
    proofText: samples[quest.category] || samples['quick-task'],
    imageUrl: '/uploads/seed-demo-proof.svg',
    submittedAt: nowIso(),
    simulated: true,
  };
  quest.status = 'in_review';
  writeDb(db);
  res.json({ quest, users: publicUsers(db) });
});

/* ─────────────────── marketplace listing escrow flow ─────────────────── */

// Buyer reserves a listing with Pi escrow: Pi is deducted in Demo mode (or was
// just paid through Pi.createPayment in Pi Browser), and the listing moves to
// `escrow_locked` with the buyer and escrow transaction recorded.
app.post('/api/quests/:id/reserve', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (kindOf(quest) !== 'listing')
    return fail(res, 400, 'Only marketplace listings can be reserved with escrow.');
  if (quest.status !== 'open')
    return fail(res, 409, 'This listing is no longer available.');

  const b = req.body || {};
  const buyerName = sanitizeStr(b.buyer, 40);
  const buyer = db.users[buyerName];
  if (!buyer) return fail(res, 404, 'Buyer account not found.');
  if (buyerName === quest.requester)
    return fail(res, 400, 'You cannot buy your own listing.');
  if (!buyer.kycVerified)
    return fail(res, 403, 'Only KYC-verified Pioneers can pay with escrow.');

  const price = round2(quest.rewardPi);
  const payment = b.payment && typeof b.payment === 'object' ? b.payment : {};
  const payMode = payment.mode === 'pi' ? 'pi' : 'demo';

  if (payMode === 'demo' && Number(buyer.balancePi || 0) < price) {
    return fail(
      res,
      400,
      `Not enough demo balance (${Number(buyer.balancePi || 0).toFixed(2)} π). Lower the price or switch to Pi Browser for a real Pi payment.`
    );
  }
  if (payMode === 'demo') buyer.balancePi = round2(Number(buyer.balancePi || 0) - price);

  const lockedAt = nowIso();
  const txid = sanitizeStr(payment.txid, 80) || newId('demo_tx');
  const paymentId = sanitizeStr(payment.paymentId, 80) || newId('demo-pay');

  quest.buyer = buyerName;
  quest.status = 'escrow_locked';
  quest.escrow = { mode: payMode, paymentId, txid, lockedAt };
  quest.escrowTx = txid;

  db.ledger.push({
    id: newId('l'),
    username: buyerName,
    type: 'escrow',
    direction: 'out',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: -price,
    status: 'escrow',
    txid,
    note: 'Locked in escrow — released to the seller when you confirm delivery',
    createdAt: lockedAt,
  });

  if (payMode === 'pi') {
    db.payments.push({
      id: paymentId,
      kind: 'listing_escrow',
      username: buyerName,
      questId: quest.id,
      amountPi: price,
      txid,
      createdAt: lockedAt,
    });
  }

  writeDb(db);
  res.json({ quest, buyer: publicUser(buyer), users: publicUsers(db) });
});

// Buyer confirms they received the item / service → escrow is released to the
// seller minus the 5% platform fee, and the listing becomes `completed`.
app.post('/api/quests/:id/confirm-delivery', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (kindOf(quest) !== 'listing')
    return fail(res, 400, 'Only marketplace listings use delivery confirmation.');
  if (quest.status !== 'escrow_locked')
    return fail(res, 409, 'This sale is not waiting for delivery confirmation.');

  const actor = sanitizeStr(req.body?.actor, 40);
  if (!quest.buyer || actor !== quest.buyer)
    return fail(res, 403, 'Only the buyer can confirm delivery and release Pi.');

  const seller = db.users[quest.requester];
  const buyer = db.users[quest.buyer];
  if (!seller || !buyer) return fail(res, 404, 'Trader account not found.');

  const price = round2(quest.rewardPi);
  const feePi = round2(price * PLATFORM_FEE_RATE);
  const netPi = round2(price - feePi);
  const approvedAt = nowIso();
  const txid = newId('demo_tx');

  seller.balancePi = round2(Number(seller.balancePi || 0) + netPi);
  seller.earnedPi = round2(Number(seller.earnedPi || 0) + netPi);
  seller.completedQuests = Number(seller.completedQuests || 0) + 1;
  buyer.spentPi = round2(Number(buyer.spentPi || 0) + price);

  quest.status = 'completed';
  quest.completion = {
    approvedAt,
    confirmedAt: approvedAt,
    feePi,
    netPi,
    txid,
    paymentId: quest.escrow?.paymentId || null,
    confirmedBy: buyer.username,
    releasedTo: seller.username,
  };

  db.ledger.push({
    id: newId('l'),
    username: seller.username,
    type: 'earning',
    direction: 'in',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: netPi,
    grossPi: price,
    feePi,
    status: 'completed',
    txid,
    note: `Escrow released by @${buyer.username} · 5% platform fee (${feePi.toFixed(2)} π)`,
    createdAt: approvedAt,
  });
  db.ledger.push({
    id: newId('l'),
    username: buyer.username,
    type: 'purchase',
    direction: 'out',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: -price,
    status: 'completed',
    txid,
    note: `Escrow released to @${seller.username} · 5% platform fee (${feePi.toFixed(2)} π)`,
    createdAt: approvedAt,
  });

  writeDb(db);
  res.json({
    quest,
    feePi,
    netPi,
    seller: publicUser(seller),
    buyer: publicUser(buyer),
    users: publicUsers(db),
  });
});

// Demo Pioneer Mode helper: lets the seller simulate a KYC-verified Pioneer
// buying their own listing into escrow, so one person can experience the whole
// list → escrow locked → confirm delivery → review loop.
app.post('/api/quests/:id/simulate-purchase', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (kindOf(quest) !== 'listing')
    return fail(res, 400, 'Only marketplace listings can be bought.');
  if (quest.status !== 'open') return fail(res, 409, 'This listing is no longer open.');
  const actor = sanitizeStr(req.body?.actor, 40);
  if (actor !== quest.requester)
    return fail(res, 403, 'Only the seller can simulate a purchase for this listing.');

  const price = round2(quest.rewardPi);
  const candidates = Object.values(db.users).filter(
    (u) => u.username !== quest.requester && u.kycVerified && !u.isDemo
  );
  const affordable = candidates.filter((u) => Number(u.balancePi || 0) >= price);
  const pool = affordable.length ? affordable : candidates;
  if (!pool.length) return fail(res, 409, 'No demo buyer is available for this listing.');
  const buyer = pool[crypto.randomInt(0, pool.length)];

  const lockedAt = nowIso();
  const paymentId = newId('demo-pay');
  const txid = newId('demo_tx');
  buyer.balancePi = round2(Math.max(0, Number(buyer.balancePi || 0) - price));

  quest.buyer = buyer.username;
  quest.status = 'escrow_locked';
  quest.escrow = { mode: 'demo', paymentId, txid, lockedAt, simulated: true };
  quest.escrowTx = txid;

  db.ledger.push({
    id: newId('l'),
    username: buyer.username,
    type: 'escrow',
    direction: 'out',
    questId: quest.id,
    questTitle: quest.title,
    amountPi: -price,
    status: 'escrow',
    txid,
    note: 'Locked in escrow — released to the seller when you confirm delivery',
    createdAt: lockedAt,
  });

  writeDb(db);
  res.json({ quest, buyer: publicUser(buyer), users: publicUsers(db) });
});

/* ──────────────────────── verified escrow reviews ───────────────────── */

// Either side of a completed quest or escrow sale can leave one 1–5★ review
// of the other. The target's rating, ratingCount and trustScore update.
app.post('/api/quests/:id/review', (req, res) => {
  const db = readDb();
  const quest = db.quests.find((q) => q.id === req.params.id);
  if (!quest) return fail(res, 404, 'Quest not found.');
  if (quest.status !== 'completed')
    return fail(res, 409, 'You can review a transaction once it is completed.');

  const b = req.body || {};
  const reviewerName = sanitizeStr(b.reviewer, 40);
  const reviewer = db.users[reviewerName];
  if (!reviewer) return fail(res, 404, 'Reviewer account not found.');

  const rating = Math.round(Number(b.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5)
    return fail(res, 400, 'Rating must be between 1 and 5 stars.');
  const comment = sanitizeMultiline(b.comment, 600);
  if (comment.length < 3)
    return fail(res, 400, 'Write a short review comment (3+ characters).');

  const listing = kindOf(quest) === 'listing';
  const sellerName = quest.requester;
  const performerName = quest.submission?.performer || null;
  const buyerName = quest.buyer || null;
  const other = (name) => (name && name !== reviewerName ? name : null);

  let revieweeName = null;
  if (listing) {
    if (reviewerName === sellerName) revieweeName = other(buyerName);
    else if (reviewerName === buyerName) revieweeName = other(sellerName);
  } else {
    if (reviewerName === sellerName) revieweeName = other(performerName);
    else if (reviewerName === performerName) revieweeName = other(sellerName);
  }
  if (!revieweeName)
    return fail(
      res,
      403,
      'Only the two Pioneers in this completed transaction can leave a review.'
    );
  const reviewee = db.users[revieweeName];
  if (!reviewee) return fail(res, 404, 'Review target account not found.');

  quest.reviews = Array.isArray(quest.reviews) ? quest.reviews : [];
  if (quest.reviews.some((r) => r.reviewer === reviewerName))
    return fail(res, 409, 'You have already reviewed this transaction.');

  const createdAt = nowIso();
  const review = {
    id: newId('rev'),
    reviewer: reviewerName,
    reviewee: revieweeName,
    rating,
    comment,
    verifiedEscrow: true,
    createdAt,
  };
  quest.reviews.push(review);

  const oldCount = Math.max(0, Number(reviewee.ratingCount) || 0);
  const oldRating = Number(reviewee.rating) || 0;
  const newCount = oldCount + 1;
  const newRating = round2((oldRating * oldCount + rating) / newCount);
  const trustDelta = { 5: 2, 4: 1, 3: -1, 2: -3, 1: -5 }[rating] ?? 0;
  const oldTrust = Number(reviewee.trustScore) || 0;
  reviewee.rating = newRating;
  reviewee.ratingCount = newCount;
  reviewee.trustScore = Math.max(0, Math.min(100, Math.round(oldTrust + trustDelta)));

  writeDb(db);
  res.status(201).json({
    quest,
    review,
    reviewee: publicUser(reviewee),
    users: publicUsers(db),
  });
});

app.get('/api/users/:username', (req, res) => {
  const db = readDb();
  const user = db.users[req.params.username];
  if (!user) return fail(res, 404, 'User not found.');
  const posted = db.quests.filter((q) => q.requester === user.username);
  const performed = db.quests.filter((q) => q.submission?.performer === user.username);
  const purchased = db.quests.filter((q) => q.buyer === user.username);
  const reviews = db.quests.flatMap((q) =>
    (q.reviews || [])
      .filter((r) => r.reviewee === user.username)
      .map((r) => ({ ...r, questId: q.id, questTitle: q.title }))
  );
  const ledger = db.ledger
    .filter((l) => l.username === user.username)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ user, posted, performed, purchased, reviews, ledger });
});

/* ───────────────────────── Pi Server API proxy ─────────────────────── */

// Called after Pi.authenticate() in Pi Browser. Verifies the access token
// against Pi's /me endpoint when PI_API_KEY is configured, then upserts the
// Pioneer account locally.
app.post('/api/auth/pi', async (req, res) => {
  const db = readDb();
  const { accessToken, user: clientUser } = req.body || {};
  let username = sanitizeStr(clientUser?.username, 40);
  let uid = sanitizeStr(clientUser?.uid, 80);
  let verifiedByPi = false;

  if (PI_API_KEY && accessToken) {
    try {
      const r = await fetch(`${PI_API_BASE}/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!r.ok) return fail(res, 401, 'Pi authentication failed. Please reopen Pi Browser.');
      const me = await r.json();
      username = sanitizeStr(me.username, 40) || username;
      uid = sanitizeStr(me.uid, 80) || uid;
      verifiedByPi = true;
    } catch (err) {
      return fail(res, 502, `Could not reach Pi API: ${err.message}`);
    }
  }

  if (!username) return fail(res, 400, 'Missing Pi username.');
  username = username.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 40) || DEMO_USERNAME;

  let user = db.users[username];
  if (!user) {
    user = {
      username,
      piUid: uid || null,
      kycVerified: true, // Pi.authenticate is only offered to KYC'd Pioneers
      kycTier: 'KYC Verified Pioneer',
      trustScore: 80,
      rating: 0,
      ratingCount: 0,
      country: 'Pi Network',
      languages: ['English'],
      balancePi: 10,
      earnedPi: 0,
      spentPi: 0,
      completedQuests: 0,
      postedQuests: 0,
      joinedAt: nowIso(),
      color: '#5B2C83',
    };
    db.users[username] = user;
    writeDb(db);
  }
  res.json({ user: publicUser(user), verifiedByPi, mode: verifiedByPi ? 'pi' : 'pi-unverified' });
});

// Server-side approval step of Pi.createPayment (Pi Server API).
app.post('/api/pi/approve', async (req, res) => {
  const paymentId = sanitizeStr(req.body?.paymentId, 100);
  if (!paymentId) return fail(res, 400, 'paymentId is required.');

  if (!PI_API_KEY) {
    return res.json({
      demo: true,
      approved: true,
      paymentId,
      note: 'PI_API_KEY not configured — demo approval simulated.',
    });
  }
  try {
    const r = await piRequest(`/payments/${encodeURIComponent(paymentId)}/approve`, {
      method: 'POST',
      body: {},
    });
    if (!r.ok)
      return fail(res, 502, r.data?.message || `Pi API approve failed (${r.status}).`);
    return res.json({ demo: false, approved: true, payment: r.data });
  } catch (err) {
    return fail(res, 502, `Could not reach Pi API: ${err.message}`);
  }
});

// Server-side completion step of Pi.createPayment (Pi Server API).
app.post('/api/pi/complete', async (req, res) => {
  const paymentId = sanitizeStr(req.body?.paymentId, 100);
  const txid = sanitizeStr(req.body?.txid, 120);
  if (!paymentId) return fail(res, 400, 'paymentId is required.');
  if (!txid) return fail(res, 400, 'txid is required.');

  if (!PI_API_KEY) {
    return res.json({
      demo: true,
      completed: true,
      paymentId,
      txid,
      note: 'PI_API_KEY not configured — demo completion simulated.',
    });
  }
  try {
    const r = await piRequest(`/payments/${encodeURIComponent(paymentId)}/complete`, {
      method: 'POST',
      body: { txid },
    });
    if (!r.ok)
      return fail(res, 502, r.data?.message || `Pi API complete failed (${r.status}).`);
    return res.json({ demo: false, completed: true, payment: r.data });
  } catch (err) {
    return fail(res, 502, `Could not reach Pi API: ${err.message}`);
  }
});

// Look up a payment (debugging + verification).
app.get('/api/pi/payment/:paymentId', async (req, res) => {
  const paymentId = sanitizeStr(req.params.paymentId, 100);
  if (!PI_API_KEY) {
    return res.json({
      demo: true,
      payment: {
        identifier: paymentId,
        status: 'completed',
        amount: 0,
        transaction: { txid: 'demo-tx' },
      },
      note: 'PI_API_KEY not configured — demo payment object.',
    });
  }
  try {
    const r = await piRequest(`/payments/${encodeURIComponent(paymentId)}`);
    if (!r.ok) return fail(res, 502, r.data?.message || `Pi API lookup failed (${r.status}).`);
    return res.json({ demo: false, payment: r.data });
  } catch (err) {
    return fail(res, 502, `Could not reach Pi API: ${err.message}`);
  }
});

// Pi.authenticate() gives us any incomplete payment found in the user's
// wallet. We look it up and either approve or complete it so no Pi is stuck.
app.post('/api/pi/incomplete', async (req, res) => {
  const paymentId = sanitizeStr(req.body?.paymentId, 100);
  if (!paymentId) return fail(res, 400, 'paymentId is required.');
  if (!PI_API_KEY) {
    return res.json({ demo: true, handled: true, paymentId });
  }
  try {
    const found = await piRequest(`/payments/${encodeURIComponent(paymentId)}`);
    if (!found.ok)
      return fail(res, 502, found.data?.message || 'Could not fetch incomplete payment.');
    const payment = found.data || {};
    if (payment.status === 'cancelled' || payment.status === 'user_cancelled') {
      return res.json({ handled: false, status: payment.status });
    }
    let result;
    if (payment.status === 'approved' && payment.transaction?.txid) {
      result = await piRequest(`/payments/${encodeURIComponent(paymentId)}/complete`, {
        method: 'POST',
        body: { txid: payment.transaction.txid },
      });
    } else if (payment.status === 'created') {
      result = await piRequest(`/payments/${encodeURIComponent(paymentId)}/approve`, {
        method: 'POST',
        body: {},
      });
    } else {
      return res.json({ handled: true, status: payment.status });
    }
    return res.json({ handled: result.ok, status: result.data?.status || null });
  } catch (err) {
    return fail(res, 502, `Could not reach Pi API: ${err.message}`);
  }
});

// Unknown API routes → JSON 404.
app.use('/api', (_req, res) => fail(res, 404, 'API route not found.'));

/* ─────────────────────── static SPA + uploads ──────────────────────── */

// Pi domain-ownership verification file. The value is injected from the hosting
// provider's secret store (PI_VALIDATION_KEY) and never committed to the repo.
app.get('/validation-key.txt', (_req, res) => {
  const key = String(process.env.PI_VALIDATION_KEY || '').trim();
  if (!key) return res.status(404).type('text/plain').send('Not found');
  res.set('Cache-Control', 'no-store');
  return res.type('text/plain').send(key);
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '1h', fallthrough: true }));
app.use(express.static(DIST_DIR, { index: false, maxAge: '1h' }));

// SPA fallback for any non-API GET (/, /post, /quest/:id, /wallet, /privacy, /terms…).
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads'))
    return next();
  // Missing static asset (has a file extension) → real 404 instead of the SPA shell.
  if (path.extname(req.path)) return res.status(404).type('text/plain').send('Not found');
  const indexFile = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexFile)) {
    return res
      .status(503)
      .type('text/plain')
      .send(
        'Pi Local Quest: frontend is not built yet. Run `npm run build` (or use `npm run dev` and open http://localhost:5173).'
      );
  }
  return res.sendFile(indexFile);
});

// Central error handler.
app.use((err, _req, res, _next) => {
  console.error('[pi-local-quest] Unhandled error:', err);
  if (res.headersSent) return;
  if (err?.type === 'entity.too.large')
    return fail(res, 413, 'Request is too large. Please use an image under 4 MB.');
  return fail(res, 500, 'Something went wrong on the server.');
});

app.listen(PORT, () => {
  console.log('──────────────────────────────────────────────────────────');
  console.log('  Pi Local Quest server is running');
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  Pi API key: ${PI_API_KEY ? 'configured (' + (PI_SANDBOX ? 'testnet' : 'mainnet') + ')' : 'not set → Demo Pioneer Mode'}`);
  console.log('──────────────────────────────────────────────────────────');
});
