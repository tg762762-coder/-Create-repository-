// End-to-end API test for Pi Local Quest v1.2
// (quests + used goods / skill listings + two-way Pi escrow + reviews + U2A/A2U architecture page).
//
// Usage: node tests/e2e.mjs
// Spawns the real Express server on a throw-away DATA_DIR and port.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 3111;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'plq-e2e-'));
const VALIDATION_KEY = 'plq-e2e-validation-key';

let passed = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function req(method, urlPath, body, raw = false) {
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) return { status: res.status, text: await res.text() };
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

const server = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  cwd: ROOT,
  env: {
    ...process.env,
    PORT: String(PORT),
    DATA_DIR,
    PI_API_KEY: '',
    PI_SANDBOX: 'true',
    PI_VALIDATION_KEY: VALIDATION_KEY,
    NODE_ENV: 'test',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d.toString()));
server.stderr.on('data', (d) => (serverLog += d.toString()));

let exitCode = 0;
try {
  const up = await waitForServer();
  if (!up) throw new Error(`Server did not start:\n${serverLog}`);

  /* ── 1. health, validation key, static SPA ─────────────────────── */
  console.log('\n1) Health, /validation-key.txt and SPA');
  {
    const h = await req('GET', '/api/health');
    check('GET /api/health ok', h.status === 200 && h.data?.ok === true);
    check('health reports demo mode (piConfigured false)', h.data?.piConfigured === false);
    const v = await req('GET', '/validation-key.txt', undefined, true);
    check('GET /validation-key.txt serves PI_VALIDATION_KEY', v.status === 200 && v.text.trim() === VALIDATION_KEY, `${v.status} ${v.text}`);
    const root = await req('GET', '/', undefined, true);
    check('GET / serves built SPA', root.status === 200 && root.text.includes('<div id="root">'));
    const spa = await req('GET', '/quest/some-id', undefined, true);
    check('SPA fallback serves index for /quest/:id', spa.status === 200 && spa.text.includes('<div id="root">'));
    const privacy = await req('GET', '/privacy', undefined, true);
    check('GET /privacy serves SPA shell (200)', privacy.status === 200 && privacy.text.includes('<div id="root">'));
    const terms = await req('GET', '/terms', undefined, true);
    check('GET /terms serves SPA shell (200)', terms.status === 200 && terms.text.includes('<div id="root">'));
    const about = await req('GET', '/about', undefined, true);
    check('GET /about serves SPA shell (200)', about.status === 200 && about.text.includes('<div id="root">'));
    const bundleMatch = root.text.match(/src="(\/assets\/[^"]+\.js)"/);
    const bundle = bundleMatch ? await req('GET', bundleMatch[1], undefined, true) : { status: 0, text: '' };
    check(
      'built bundle contains the Terms of Service page and /terms route',
      bundle.status === 200 && bundle.text.includes('Terms of Service') && bundle.text.includes('Platform fee') && bundle.text.includes('/terms'),
      `asset=${bundleMatch?.[1] || 'none'} status=${bundle.status}`
    );
    check(
      'built bundle contains the About page with U2A escrow / A2U settlement notice',
      bundle.status === 200 && bundle.text.includes('About Pi Local Quest') && bundle.text.includes('App-to-User') && bundle.text.includes('createPayment') && bundle.text.includes('/about'),
      `asset=${bundleMatch?.[1] || 'none'} status=${bundle.status}`
    );
  }

  /* ── 2. seeded data (SEED_VERSION 5) ───────────────────────────── */
  console.log('\n2) Seed data: kinds, listings, escrow_locked, reviews');
  let boot;
  {
    const b = await req('GET', '/api/bootstrap');
    boot = b.data;
    check('bootstrap ok with demo user iil8.pioneer', b.status === 200 && boot.user.username === 'iil8.pioneer');
    check('seed has 13 items (8 quests + 5 listings)', boot.quests.length === 13, `got ${boot.quests.length}`);
    const kinds = boot.quests.reduce((acc, q) => {
      const k = q.kind || 'quest';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {});
    check('seed has 8 quests (kind=quest)', kinds.quest === 8, JSON.stringify(kinds));
    check('seed has 5 listings (kind=listing)', kinds.listing === 5, JSON.stringify(kinds));
    const sony = boot.quests.find((q) => q.id === 'l-sony-wh1000xm5');
    check('Sony WH-1000XM5 listing seeded as used-item', sony?.kind === 'listing' && sony?.category === 'used-item' && sony?.status === 'open' && sony?.rewardPi === 14.5);
    const korean = boot.quests.find((q) => q.id === 'l-korean-conversation-30');
    check('30-min Korean conversation skill listing seeded (owned by demo user)', korean?.kind === 'listing' && korean?.category === 'skill-trade' && korean?.requester === 'iil8.pioneer' && korean?.status === 'open');
    const bike = boot.quests.find((q) => q.id === 'l-bike-tuneup');
    check('Bicycle tune-up skill listing seeded', bike?.kind === 'listing' && bike?.category === 'skill-trade' && bike?.status === 'open');
    const locked = boot.quests.find((q) => q.id === 'l-switch-lite');
    check('escrow_locked listing sample seeded with buyer + escrowTx', locked?.status === 'escrow_locked' && locked?.buyer === 'marcus.nyc' && Boolean(locked?.escrowTx));
    const doneSale = boot.quests.find((q) => q.id === 'l-camping-stove-2');
    check('completed listing sample seeded with reviews', doneSale?.status === 'completed' && doneSale?.reviews?.length === 2 && doneSale?.completion?.netPi === 6.17);
    const doneQuest = boot.quests.find((q) => q.id === 'q-ulsan-bus-105');
    check('completed quest sample has verified reviews', doneQuest?.reviews?.length === 2 && doneQuest?.reviews[0].verifiedEscrow === true);
    check('all original 4 quest categories still present', ['local-check', 'translation', 'photo', 'quick-task'].every((c) => boot.quests.some((q) => q.category === c && q.kind === 'quest')));
    check('stats: escrowLocked count = 1, openQuests = 9', boot.stats.escrowLocked === 1 && boot.stats.openQuests === 9, JSON.stringify(boot.stats));
    const expectedEscrow = Math.round((0.8 + 0.5 + 1.2 + 0.4 + 1.0 + 1.5 + 0.9 + 11.0) * 100) / 100;
    check('stats.escrowPi counts open quests, in-review quest + locked listing', Math.abs(boot.stats.escrowPi - expectedEscrow) < 0.001, `${boot.stats.escrowPi} vs ${expectedEscrow}`);
  }

  /* ── 3. API filters ────────────────────────────────────────────── */
  console.log('\n3) GET /api/quests filters');
  {
    const listings = await req('GET', '/api/quests?kind=listing');
    check('kind=listing returns 5 listings', listings.data.quests.length === 5 && listings.data.quests.every((q) => q.kind === 'listing'));
    const quests = await req('GET', '/api/quests?kind=quest');
    check('kind=quest returns 8 quests', quests.data.quests.length === 8 && quests.data.quests.every((q) => q.kind === 'quest'));
    const used = await req('GET', '/api/quests?category=used-item');
    check('category=used-item returns 3 used goods', used.data.quests.length === 3 && used.data.quests.every((q) => q.category === 'used-item'));
    const lockedStatus = await req('GET', '/api/quests?status=escrow_locked');
    check('status=escrow_locked returns the locked listing', lockedStatus.data.quests.length === 1 && lockedStatus.data.quests[0].id === 'l-switch-lite');
    const search = await req('GET', '/api/quests?q=switch');
    check('search finds listing by title', search.data.quests.some((q) => q.id === 'l-switch-lite'));
  }

  /* ── 4. Post a quest (bounty, funded by requester) ─────────────── */
  console.log('\n4) Post a quest → simulate proof → approve → release → review');
  let newQuestId;
  {
    const before = (await req('GET', '/api/bootstrap')).data.user.balancePi;
    const c = await req('POST', '/api/quests', {
      kind: 'quest',
      title: 'Verify the new bakery opens on Sundays',
      description: 'Please walk past the corner bakery on Sunday morning and confirm whether the lights are on and the door is open.',
      category: 'local-check',
      region: 'Ulsan, South Korea',
      language: 'Korean / English',
      rewardPi: 1.0,
      estimatedMinutes: 15,
      requester: 'iil8.pioneer',
      payment: { mode: 'demo' },
    });
    check('POST /api/quests creates quest', c.status === 201 && c.data.quest.kind === 'quest' && c.data.quest.status === 'open', JSON.stringify(c.data));
    newQuestId = c.data.quest.id;
    check('quest escrow locked from requester balance', before - c.data.user.balancePi === 1.0, `${before} → ${c.data.user.balancePi}`);
    check('quest escrow object recorded', c.data.quest.escrow?.mode === 'demo' && Boolean(c.data.quest.escrow?.txid));
    check('new quest has empty reviews array', Array.isArray(c.data.quest.reviews) && c.data.quest.reviews.length === 0);

    const badCat = await req('POST', '/api/quests', {
      kind: 'quest',
      title: 'Invalid category quest test',
      description: 'This quest uses a listing category with kind quest and should be rejected.',
      category: 'used-item',
      region: 'Ulsan, South Korea',
      rewardPi: 1,
      estimatedMinutes: 10,
      requester: 'iil8.pioneer',
      payment: { mode: 'demo' },
    });
    check('quest with listing category rejected (400)', badCat.status === 400);

    const sim = await req('POST', `/api/quests/${newQuestId}/simulate-submission`, { actor: 'iil8.pioneer' });
    check('simulate-submission → in_review', sim.status === 200 && sim.data.quest.status === 'in_review' && Boolean(sim.data.quest.submission?.performer));
    const performerName = sim.data.quest.submission.performer;

    const earlyReview = await req('POST', `/api/quests/${newQuestId}/review`, { reviewer: 'iil8.pioneer', rating: 5, comment: 'Too early' });
    check('review before completion rejected (409)', earlyReview.status === 409);

    const ap = await req('POST', `/api/quests/${newQuestId}/approve`, { actor: 'iil8.pioneer' });
    check('approve → completed, 5% fee', ap.status === 200 && ap.data.quest.status === 'completed' && ap.data.feePi === 0.05 && ap.data.netPi === 0.95);

    const perfBefore = ap.data.performer;
    const rev = await req('POST', `/api/quests/${newQuestId}/review`, {
      reviewer: 'iil8.pioneer',
      rating: 5,
      comment: 'Quick, clear proof with a photo — exactly what I asked for.',
    });
    check('review by requester succeeds (201)', rev.status === 201 && rev.data.review.reviewee === performerName && rev.data.review.rating === 5);
    check('review updates reviewee ratingCount + rating', rev.data.reviewee.ratingCount === perfBefore.ratingCount + 1);
    const expRating = Math.round(((perfBefore.rating * perfBefore.ratingCount + 5) / (perfBefore.ratingCount + 1)) * 100) / 100;
    check('rating recalculated correctly', rev.data.reviewee.rating === expRating, `${rev.data.reviewee.rating} vs ${expRating}`);
    check('trustScore increased by +2 for 5★', rev.data.reviewee.trustScore === Math.min(100, perfBefore.trustScore + 2), `${perfBefore.trustScore} → ${rev.data.reviewee.trustScore}`);

    const dup = await req('POST', `/api/quests/${newQuestId}/review`, { reviewer: 'iil8.pioneer', rating: 4, comment: 'Second review should fail' });
    check('duplicate review rejected (409)', dup.status === 409);
    const outsiderName = ['jules.paris', 'marcus.nyc', 'minji.k', 'kaito.tokyo'].find(
      (n) => n !== performerName && n !== 'iil8.pioneer'
    );
    const outsider = await req('POST', `/api/quests/${newQuestId}/review`, { reviewer: outsiderName, rating: 1, comment: 'Not part of this deal' });
    check('non-participant review rejected (403)', outsider.status === 403, `${outsider.status} ${JSON.stringify(outsider.data)}`);
    const badRating = await req('POST', `/api/quests/${newQuestId}/review`, { reviewer: performerName, rating: 6, comment: 'Bad rating value' });
    check('rating outside 1–5 rejected (400)', badRating.status === 400);
    const noComment = await req('POST', `/api/quests/${newQuestId}/review`, { reviewer: performerName, rating: 5, comment: ' ' });
    check('empty comment rejected (400)', noComment.status === 400);

    const rev2 = await req('POST', `/api/quests/${newQuestId}/review`, {
      reviewer: performerName,
      rating: 4,
      comment: 'Clear instructions and fast approval after the proof went in.',
    });
    check('performer can review the requester', rev2.status === 201 && rev2.data.review.reviewee === 'iil8.pioneer');
    check('4★ review moves trustScore +1', rev2.data.reviewee.trustScore === 95, `got ${rev2.data.reviewee.trustScore}`);
    const after = await req('GET', `/api/quests/${newQuestId}`);
    check('quest detail exposes 2 verified reviews', after.data.quest.reviews.length === 2 && after.data.quest.reviews.every((r) => r.verifiedEscrow));
  }

  /* ── 5. Create listing (no payment at posting) ─────────────────── */
  console.log('\n5) Create a used-item listing → reserve → confirm delivery');
  let listingId;
  let balanceBeforeListing;
  {
    balanceBeforeListing = (await req('GET', '/api/bootstrap')).data.user.balancePi;
    const bad = await req('POST', '/api/quests', {
      kind: 'listing',
      title: 'Bad listing category test',
      description: 'A listing must use used-item or skill-trade, so this should be rejected by the server.',
      category: 'photo',
      region: 'Ulsan, South Korea',
      rewardPi: 5,
      estimatedMinutes: 15,
      requester: 'iil8.pioneer',
    });
    check('listing with quest category rejected (400)', bad.status === 400);

    const c = await req('POST', '/api/quests', {
      kind: 'listing',
      title: 'Sony WH-1000XM4 headphones, great condition',
      description: 'Second-hand noise-cancelling headphones with case and cable. Local pickup in Ulsan, mint condition.',
      category: 'used-item',
      region: 'Ulsan, South Korea',
      language: 'Korean / English',
      rewardPi: 8.5,
      estimatedMinutes: 20,
      requester: 'iil8.pioneer',
    });
    check('POST listing succeeds (201), status open', c.status === 201 && c.data.quest.kind === 'listing' && c.data.quest.status === 'open', JSON.stringify(c.data));
    listingId = c.data.quest.id;
    check('listing has no escrow/payment at posting', c.data.quest.escrow === null && c.data.quest.buyer === null);
    const afterBal = c.data.user.balancePi;
    check('seller demo balance unchanged by listing', afterBal === balanceBeforeListing, `${balanceBeforeListing} → ${afterBal}`);

    const sub = await req('POST', `/api/quests/${listingId}/submit`, {
      performer: 'minji.k',
      proofText: 'This should be rejected because listings do not take proof submissions at all.',
    });
    check('proof submission on listing rejected (400)', sub.status === 400);

    const ownBuy = await req('POST', `/api/quests/${listingId}/reserve`, { buyer: 'iil8.pioneer', payment: { mode: 'demo' } });
    check('seller cannot buy own listing (400)', ownBuy.status === 400);

    const poor = await req('POST', '/api/quests/l-sony-wh1000xm5/reserve', { buyer: 'amara.lagos', payment: { mode: 'demo' } });
    check('reserve with insufficient demo balance rejected (400)', poor.status === 400);

    const questReserve = await req('POST', `/api/quests/${newQuestId}/reserve`, { buyer: 'marcus.nyc', payment: { mode: 'demo' } });
    check('reserve on a quest (non-listing) rejected (400)', questReserve.status === 400);

    const buyerBefore = (await req('GET', '/api/bootstrap?username=marcus.nyc')).data.user;
    const r = await req('POST', `/api/quests/${listingId}/reserve`, {
      buyer: 'marcus.nyc',
      payment: { mode: 'demo' },
    });
    check('reserve → status escrow_locked, buyer + escrowTx recorded', r.status === 200 && r.data.quest.status === 'escrow_locked' && r.data.quest.buyer === 'marcus.nyc' && Boolean(r.data.quest.escrowTx), JSON.stringify(r.data));
    check('escrow object has mode demo + txid', r.data.quest.escrow?.mode === 'demo' && Boolean(r.data.quest.escrow?.txid) && Boolean(r.data.quest.escrow?.lockedAt));
    check('buyer demo balance reduced by price', Math.abs(buyerBefore.balancePi - r.data.buyer.balancePi - 8.5) < 0.001, `${buyerBefore.balancePi} → ${r.data.buyer.balancePi}`);

    const again = await req('POST', `/api/quests/${listingId}/reserve`, { buyer: 'jules.paris', payment: { mode: 'demo' } });
    check('second reserve on locked listing rejected (409)', again.status === 409);

    const wrongConfirm = await req('POST', `/api/quests/${listingId}/confirm-delivery`, { actor: 'iil8.pioneer' });
    check('seller cannot confirm delivery (403)', wrongConfirm.status === 403);

    const sellerBefore = (await req('GET', '/api/users/iil8.pioneer')).data.user;
    const buyerStatsBefore = (await req('GET', '/api/users/marcus.nyc')).data.user;
    const conf = await req('POST', `/api/quests/${listingId}/confirm-delivery`, { actor: 'marcus.nyc' });
    check('confirm-delivery → completed with fee/net', conf.status === 200 && conf.data.quest.status === 'completed' && conf.data.feePi === 0.43 && conf.data.netPi === 8.07, JSON.stringify(conf.data?.completion));
    check('completion records confirmedBy + releasedTo', conf.data.quest.completion.confirmedBy === 'marcus.nyc' && conf.data.quest.completion.releasedTo === 'iil8.pioneer');
    check('seller balance + earned increased by netPi', Math.abs(conf.data.seller.balancePi - (sellerBefore.balancePi + 8.07)) < 0.001 && Math.abs(conf.data.seller.earnedPi - (sellerBefore.earnedPi + 8.07)) < 0.001, `${sellerBefore.balancePi} → ${conf.data.seller.balancePi}`);
    check('seller completedQuests incremented', conf.data.seller.completedQuests === sellerBefore.completedQuests + 1);
    check('buyer spentPi increased by price', Math.abs(conf.data.buyer.spentPi - (buyerStatsBefore.spentPi + 8.5)) < 0.001, `${buyerStatsBefore.spentPi} → ${conf.data.buyer.spentPi}`);
    const sellerLedger = (await req('GET', '/api/users/iil8.pioneer')).data.ledger;
    const earnEntry = sellerLedger.find((l) => l.questId === listingId && l.type === 'earning');
    const buyerLedger = (await req('GET', '/api/users/marcus.nyc')).data.ledger;
    const escrowEntry = buyerLedger.find((l) => l.questId === listingId && l.type === 'escrow');
    const purchaseEntry = buyerLedger.find((l) => l.questId === listingId && l.type === 'purchase');
    check('seller earning ledger entry written', earnEntry?.amountPi === 8.07 && earnEntry?.feePi === 0.43 && earnEntry?.status === 'completed');
    check('buyer escrow + purchase ledger entries written', escrowEntry?.amountPi === -8.5 && escrowEntry?.status === 'escrow' && purchaseEntry?.amountPi === -8.5 && purchaseEntry?.status === 'completed');

    // Reviews on completed listing
    const buyerRev = await req('POST', `/api/quests/${listingId}/review`, {
      reviewer: 'marcus.nyc',
      rating: 5,
      comment: 'Headphones were exactly as described and the escrow release was instant.',
    });
    check('buyer reviews seller after escrow sale', buyerRev.status === 201 && buyerRev.data.review.reviewee === 'iil8.pioneer' && buyerRev.data.quest.reviews.length === 1);
    const sellerRev = await req('POST', `/api/quests/${listingId}/review`, {
      reviewer: 'iil8.pioneer',
      rating: 5,
      comment: 'Easy handover and quick delivery confirmation — great buyer.',
    });
    check('seller reviews buyer after escrow sale', sellerRev.status === 201 && sellerRev.data.review.reviewee === 'marcus.nyc');
    const detail = await req('GET', `/api/quests/${listingId}`);
    check('completed listing exposes 2 verified reviews', detail.data.quest.reviews.length === 2);
  }

  /* ── 6. Demo helper: seller simulates purchase + confirm ───────── */
  console.log('\n6) Demo helper: Simulate Escrow Purchase → simulate buyer confirmation');
  {
    const c = await req('POST', '/api/quests', {
      kind: 'listing',
      title: '30-minute Korean conversation practice',
      description: 'Relaxed one-on-one Korean conversation session over voice or text — beginner friendly.',
      category: 'skill-trade',
      region: 'Ulsan, South Korea',
      language: 'Korean / English',
      rewardPi: 1.8,
      estimatedMinutes: 30,
      requester: 'iil8.pioneer',
    });
    check('skill listing created', c.status === 201 && c.data.quest.category === 'skill-trade');
    const id = c.data.quest.id;

    const outSiderSim = await req('POST', `/api/quests/${id}/simulate-purchase`, { actor: 'marcus.nyc' });
    check('non-seller cannot simulate purchase (403)', outSiderSim.status === 403);

    const sim = await req('POST', `/api/quests/${id}/simulate-purchase`, { actor: 'iil8.pioneer' });
    check('simulate-purchase locks a demo buyer in escrow', sim.status === 200 && sim.data.quest.status === 'escrow_locked' && Boolean(sim.data.buyer?.username) && sim.data.buyer.username !== 'iil8.pioneer', JSON.stringify(sim.data));
    check('simulated escrow is flagged + has tx', sim.data.quest.escrow?.simulated === true && Boolean(sim.data.quest.escrowTx));

    const conf = await req('POST', `/api/quests/${id}/confirm-delivery`, { actor: sim.data.buyer.username });
    check('simulated buyer confirmation completes the sale', conf.status === 200 && conf.data.quest.status === 'completed' && conf.data.netPi === 1.71 && conf.data.feePi === 0.09);
    const rev = await req('POST', `/api/quests/${id}/review`, {
      reviewer: 'iil8.pioneer',
      rating: 5,
      comment: 'Demo buyer confirmed delivery right away — smooth escrow release.',
    });
    check('seller can review simulated buyer', rev.status === 201 && rev.data.review.reviewee === sim.data.buyer.username);
  }

  /* ── 7. Regression: existing seeded flows still intact ─────────── */
  console.log('\n7) Regression checks on seeded data & existing routes');
  {
    const b = await req('GET', '/api/bootstrap');
    const inRev = b.data.quests.find((q) => q.id === 'q-manila-bakery-gf');
    check('seeded in_review quest still there', inRev?.status === 'in_review' && inRev?.submission?.performer === 'sofia.manila');
    const ap = await req('POST', '/api/quests/q-manila-bakery-gf/approve', { actor: 'iil8.pioneer' });
    check('legacy approve flow still releases reward', ap.status === 200 && ap.data.quest.status === 'completed' && ap.data.netPi === 0.85 && ap.data.feePi === 0.05);
    const lockedDetail = await req('GET', '/api/quests/l-switch-lite');
    check('escrow_locked listing detail intact', lockedDetail.data.quest.status === 'escrow_locked' && lockedDetail.data.quest.buyer === 'marcus.nyc');
    const user = await req('GET', '/api/users/iil8.pioneer');
    check('GET /api/users/:username includes reviews + purchased arrays', Array.isArray(user.data.reviews) && Array.isArray(user.data.purchased) && user.data.reviews.length >= 2);
    const missing = await req('GET', '/api/quests/does-not-exist');
    check('unknown quest → 404 json', missing.status === 404 && Boolean(missing.data?.error));
  }
} catch (err) {
  failures.push(`Unexpected error: ${err?.stack || err}`);
  console.error(err);
} finally {
  server.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 200));
  try {
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

console.log(`\n${'─'.repeat(56)}`);
if (failures.length === 0) {
  console.log(`✅ E2E PASSED — ${passed} checks`);
} else {
  exitCode = 1;
  console.log(`❌ E2E FAILED — ${passed} passed, ${failures.length} failed`);
  for (const f of failures) console.log(`  - ${f}`);
  console.log('\nServer log tail:\n' + serverLog.slice(-2000));
}
process.exit(exitCode);
