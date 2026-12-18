// Seed data for Pi Local Quest — realistic global micro-quests so the feed
// is alive on first launch. Timestamps are generated relative to "now" when
// the database is first created.
import fs from 'node:fs';
import path from 'node:path';

export const SEED_VERSION = 4;
export const DEMO_USERNAME = 'iil8.pioneer';
export const PLATFORM_FEE_RATE = 0.05;

const HOUR = 3600 * 1000;

export function buildSeed(nowMs = Date.now()) {
  const ago = (h) => new Date(nowMs - h * HOUR).toISOString();
  const ahead = (h) => new Date(nowMs + h * HOUR).toISOString();

  const users = {
    'iil8.pioneer': {
      username: 'iil8.pioneer',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 94,
      rating: 4.9,
      ratingCount: 21,
      country: 'South Korea',
      languages: ['Korean', 'English'],
      balancePi: 26.5,
      earnedPi: 14.8,
      spentPi: 6.4,
      completedQuests: 7,
      postedQuests: 4,
      joinedAt: '2026-08-12T02:14:00.000Z',
      color: '#5B2C83',
      isDemo: true,
    },
    'marcus.nyc': {
      username: 'marcus.nyc',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 92,
      rating: 4.8,
      ratingCount: 14,
      country: 'United States',
      languages: ['English'],
      balancePi: 12.4,
      earnedPi: 8.2,
      spentPi: 9.6,
      completedQuests: 19,
      postedQuests: 11,
      joinedAt: '2026-05-03T15:40:00.000Z',
      color: '#3B6FE0',
    },
    'minji.k': {
      username: 'minji.k',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 97,
      rating: 5.0,
      ratingCount: 38,
      country: 'South Korea',
      languages: ['Korean', 'English'],
      balancePi: 41.2,
      earnedPi: 33.9,
      spentPi: 12.1,
      completedQuests: 41,
      postedQuests: 9,
      joinedAt: '2025-11-02T08:20:00.000Z',
      color: '#D6457A',
    },
    'kaito.tokyo': {
      username: 'kaito.tokyo',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 96,
      rating: 4.9,
      ratingCount: 30,
      country: 'Japan',
      languages: ['Japanese', 'English'],
      balancePi: 28.7,
      earnedPi: 22.4,
      spentPi: 10.3,
      completedQuests: 35,
      postedQuests: 12,
      joinedAt: '2026-01-19T04:05:00.000Z',
      color: '#1D8A61',
    },
    'amara.lagos': {
      username: 'amara.lagos',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 89,
      rating: 4.7,
      ratingCount: 11,
      country: 'Nigeria',
      languages: ['English'],
      balancePi: 9.3,
      earnedPi: 6.8,
      spentPi: 4.2,
      completedQuests: 18,
      postedQuests: 7,
      joinedAt: '2026-06-08T11:30:00.000Z',
      color: '#E07B1F',
    },
    'lucia.madrid': {
      username: 'lucia.madrid',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 95,
      rating: 4.9,
      ratingCount: 23,
      country: 'Spain',
      languages: ['Spanish', 'English'],
      balancePi: 19.6,
      earnedPi: 15.5,
      spentPi: 8.1,
      completedQuests: 27,
      postedQuests: 8,
      joinedAt: '2026-03-27T17:45:00.000Z',
      color: '#B4532A',
    },
    'emre.istanbul': {
      username: 'emre.istanbul',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 91,
      rating: 4.8,
      ratingCount: 16,
      country: 'Türkiye',
      languages: ['Turkish', 'English'],
      balancePi: 14.1,
      earnedPi: 10.7,
      spentPi: 6.9,
      completedQuests: 22,
      postedQuests: 6,
      joinedAt: '2026-04-11T09:10:00.000Z',
      color: '#8B5CF6',
    },
    'noah.sydney': {
      username: 'noah.sydney',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 93,
      rating: 4.9,
      ratingCount: 12,
      country: 'Australia',
      languages: ['English'],
      balancePi: 17.8,
      earnedPi: 11.9,
      spentPi: 7.4,
      completedQuests: 16,
      postedQuests: 9,
      joinedAt: '2026-02-14T21:25:00.000Z',
      color: '#2563A8',
    },
    'sofia.manila': {
      username: 'sofia.manila',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 88,
      rating: 4.8,
      ratingCount: 20,
      country: 'Philippines',
      languages: ['Filipino', 'English'],
      balancePi: 16.2,
      earnedPi: 13.1,
      spentPi: 5.8,
      completedQuests: 29,
      postedQuests: 5,
      joinedAt: '2026-05-22T06:00:00.000Z',
      color: '#C2417A',
    },
    'jules.paris': {
      username: 'jules.paris',
      kycVerified: true,
      kycTier: 'KYC Verified Pioneer',
      trustScore: 98,
      rating: 5.0,
      ratingCount: 44,
      country: 'France',
      languages: ['French', 'English'],
      balancePi: 52.3,
      earnedPi: 45.8,
      spentPi: 15.2,
      completedQuests: 52,
      postedQuests: 14,
      joinedAt: '2025-09-30T12:00:00.000Z',
      color: '#0F766E',
    },
  };

  const quests = [
    {
      id: 'q-gwangjang-stall12',
      title: 'Check if Gwangjang Market stall #12 is open this Saturday',
      description:
        "I'm flying into Seoul next week and dreaming about the famous mayak gimbap. Could a local Pioneer walk past the food alley around 1pm and confirm (1) whether stall #12 is open, (2) the current price per roll, and (3) the approximate queue wait? A short note plus a photo of the stall sign is perfect.",
      category: 'local-check',
      region: 'Seoul, South Korea',
      language: 'Korean → English',
      rewardPi: 0.8,
      estimatedMinutes: 15,
      status: 'open',
      requester: 'marcus.nyc',
      createdAt: ago(3),
      expiresAt: ahead(45),
      urgent: false,
      views: 48,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-01', txid: 'demo-tx-seed-01' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-korean-menu-translation',
      title: 'Translate 5 Korean street-food menu lines into natural English',
      description:
        "I'm designing a food-tour zine for my customers in Lagos. Please translate these menu lines into appetizing, natural English (not word-for-word): 떡볶이, 순대, 김말이, 어묵, and 튀김. Add a one-line description for each dish so tourists know what it is.",
      category: 'translation',
      region: 'Seoul, South Korea',
      language: 'Korean → English',
      rewardPi: 0.5,
      estimatedMinutes: 10,
      status: 'open',
      requester: 'amara.lagos',
      createdAt: ago(6),
      expiresAt: ahead(66),
      urgent: false,
      views: 31,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-02', txid: 'demo-tx-seed-02' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-shibuya-hachiko-photo',
      title: 'Take a daytime photo of the Hachiko exit crowd level at Shibuya Station',
      description:
        "I'm planning a shoot and need to know how busy the Hachiko exit gets around midday on a weekday. Please take a clear photo from the crossing side showing the crowd level and the Hachiko statue, and tell me the exact time you took it.",
      category: 'photo',
      region: 'Tokyo, Japan',
      language: 'Japanese → English',
      rewardPi: 1.2,
      estimatedMinutes: 20,
      status: 'open',
      requester: 'noah.sydney',
      createdAt: ago(1),
      expiresAt: ahead(23),
      urgent: true,
      views: 76,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-03', txid: 'demo-tx-seed-03' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-lagos-whatsapp-check',
      title: 'Confirm a Lagos phone number is reachable on WhatsApp',
      description:
        "A supplier gave me a Lagos mobile number and I want to know if it's active on WhatsApp before I order. Please add the number, check whether it shows a business or personal profile, and tell me the display name. Do not send any message — just confirm it's reachable. I'll share the number after you accept.",
      category: 'quick-task',
      region: 'Lagos, Nigeria',
      language: 'English',
      rewardPi: 0.4,
      estimatedMinutes: 5,
      status: 'open',
      requester: 'emre.istanbul',
      createdAt: ago(9),
      expiresAt: ahead(39),
      urgent: false,
      views: 22,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-04', txid: 'demo-tx-seed-04' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-louvre-queue-check',
      title: "Check today's queue wait at the Louvre Pyramid entrance",
      description:
        "I have a ticket for 14:30 tomorrow and want to plan my morning. Could someone near the Louvre pass by the Pyramid entrance and check: current queue length, whether the 'with ticket' line is faster, and today's closing time? A photo of the queue helps.",
      category: 'local-check',
      region: 'Paris, France',
      language: 'French → English',
      rewardPi: 1.0,
      estimatedMinutes: 15,
      status: 'open',
      requester: 'kaito.tokyo',
      createdAt: ago(14),
      expiresAt: ahead(34),
      urgent: false,
      views: 59,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-05', txid: 'demo-tx-seed-05' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-bondi-sunset-photo',
      title: 'Photograph the sunset from the Bondi Beach northern lookout',
      description:
        "I'm painting a Bondi sunset for a friend and can't travel right now. Take a wide photo from the northern end of Bondi Beach (near the Icebergs pool) about 15 minutes before sunset. Portrait or landscape both fine — just keep the horizon level and send the exact time.",
      category: 'photo',
      region: 'Sydney, Australia',
      language: 'English',
      rewardPi: 1.5,
      estimatedMinutes: 25,
      status: 'open',
      requester: 'lucia.madrid',
      createdAt: ago(26),
      expiresAt: ahead(22),
      urgent: false,
      views: 64,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-06', txid: 'demo-tx-seed-06' },
      submission: null,
      completion: null,
    },
    {
      id: 'q-manila-bakery-gf',
      title: 'Ask a Manila bakery for their gluten-free options',
      description:
        "I want to order a birthday cake for a friend in Manila who can't eat gluten. Please visit or call a bakery around Ermita and ask: do they have gluten-free options, what's the price range for a 6-inch cake, and how many days' notice do they need? A photo or screenshot of their menu board would be great.",
      category: 'quick-task',
      region: 'Manila, Philippines',
      language: 'Filipino → English',
      rewardPi: 0.9,
      estimatedMinutes: 15,
      status: 'in_review',
      requester: 'iil8.pioneer',
      createdAt: ago(5),
      expiresAt: ahead(43),
      urgent: false,
      views: 37,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-07', txid: 'demo-tx-seed-07' },
      submission: {
        performer: 'sofia.manila',
        proofText:
          "Visited Hope Street Bakery & Café in Ermita at 1:15pm. They have 2 gluten-free options: a flourless chocolate cake (₱650 for 6-inch) and a GF mango cheesecake slice (₱180). A custom 6-inch GF cake needs 3 days' notice and a 50% deposit. Talked to Ana at the counter — she recommends calling ahead on weekends. Photo of the menu board attached.",
        imageUrl: '/uploads/seed-manila-bakery-proof.svg',
        submittedAt: ago(1),
      },
      completion: null,
    },
    {
      id: 'q-ulsan-bus-105',
      title: 'Verify the new bus route 105 stops at Ulsan Taehwagang Station',
      description:
        "I'm planning a day trip to Ulsan and heard route 105 was extended. Can a local check whether bus 105 stops at Taehwagang Station (태화강역) and how often it runs on weekdays? A photo of the route board at the stop would settle it.",
      category: 'local-check',
      region: 'Ulsan, South Korea',
      language: 'Korean → English',
      rewardPi: 0.8,
      estimatedMinutes: 15,
      status: 'completed',
      requester: 'kaito.tokyo',
      createdAt: ago(30),
      expiresAt: ahead(6),
      urgent: false,
      views: 41,
      escrow: { mode: 'demo', paymentId: 'demo-pay-seed-08', txid: 'demo-tx-seed-08' },
      submission: {
        performer: 'iil8.pioneer',
        proofText:
          'Checked the Taehwagang Station bus stop at 4:20pm. Route 105 (울산 버스 105) stops at Platform 3 right outside the east exit. Weekday frequency is about every 16–20 minutes between 6:00am and 10:30pm. Photo of the route board attached.',
        imageUrl: '/uploads/seed-ulsan-bus-proof.svg',
        submittedAt: ago(22),
      },
      completion: {
        approvedAt: ago(20),
        feePi: 0.04,
        netPi: 0.76,
        txid: 'demo_tx_105_ulsan',
        paymentId: 'demo-pay-seed-08',
      },
    },
  ];

  const ledger = [
    {
      id: 'l-seed-01',
      username: 'iil8.pioneer',
      type: 'earning',
      direction: 'in',
      questId: 'q-ulsan-bus-105',
      questTitle: 'Verify the new bus route 105 stops at Ulsan Taehwagang Station',
      amountPi: 0.76,
      grossPi: 0.8,
      feePi: 0.04,
      status: 'completed',
      txid: 'demo_tx_105_ulsan',
      note: 'Approved by @kaito.tokyo · 5% platform fee (0.04 π)',
      createdAt: ago(20),
    },
    {
      id: 'l-seed-02',
      username: 'iil8.pioneer',
      type: 'escrow',
      direction: 'out',
      questId: 'q-manila-bakery-gf',
      questTitle: 'Ask a Manila bakery for their gluten-free options',
      amountPi: -0.9,
      status: 'escrow',
      txid: 'demo-pay-seed-07',
      note: 'Locked in escrow — released when you approve the proof',
      createdAt: ago(5),
    },
    {
      id: 'l-seed-03',
      username: 'iil8.pioneer',
      type: 'earning',
      direction: 'in',
      questId: null,
      questTitle: 'Proofread a Korean delivery notice for a US buyer',
      amountPi: 1.14,
      grossPi: 1.2,
      feePi: 0.06,
      status: 'completed',
      txid: 'demo_tx_hist_114',
      note: 'Approved by @marcus.nyc · 5% platform fee (0.06 π)',
      createdAt: ago(72),
    },
  ];

  return {
    meta: { version: SEED_VERSION, seededAt: new Date(nowMs).toISOString() },
    users,
    quests,
    ledger,
    payments: [],
  };
}

/* ── Original SVG proof illustrations used by the seeded quests ───────── */

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const proofSvg = ({ from, to, accent, place, time, headline, lines }) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" font-family="'Segoe UI', 'Noto Sans', Arial, sans-serif">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="560" fill="url(#sky)"/>
  <circle cx="640" cy="118" r="54" fill="#ffffff" fill-opacity="0.22"/>
  <path d="M0 430 C 140 360, 260 470, 420 410 S 690 370, 800 430 L 800 560 L 0 560 Z" fill="#ffffff" fill-opacity="0.14"/>
  <rect x="46" y="46" width="150" height="40" rx="20" fill="#ffffff" fill-opacity="0.92"/>
  <circle cx="70" cy="66" r="9" fill="${accent}"/>
  <text x="88" y="72" font-size="19" font-weight="700" fill="#241436">PROOF</text>
  <text x="46" y="160" font-size="40" font-weight="800" fill="#ffffff">${esc(headline)}</text>
  <text x="46" y="202" font-size="22" fill="#ffffff" fill-opacity="0.88">${esc(place)}</text>
  <rect x="46" y="236" width="360" height="36" rx="10" fill="#241436" fill-opacity="0.34"/>
  <text x="62" y="261" font-size="18" fill="#ffffff" fill-opacity="0.95">${esc(time)}</text>
  ${lines
    .map(
      (line, i) =>
        `<text x="46" y="${330 + i * 40}" font-size="22" font-weight="600" fill="#ffffff">${esc(line)}</text>`
    )
    .join('\n  ')}
  <rect x="46" y="488" width="708" height="34" rx="10" fill="#ffffff" fill-opacity="0.16"/>
  <text x="62" y="511" font-size="16" fill="#ffffff" fill-opacity="0.9">Photo proof uploaded on Pi Local Quest · Demo Pioneer sample image</text>
</svg>`;

export function writeSeedAssets(uploadDir) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const assets = {
    'seed-manila-bakery-proof.svg': proofSvg({
      from: '#F4B400',
      to: '#C2417A',
      accent: '#5B2C83',
      place: 'Hope Street Bakery & Café · Ermita, Manila',
      time: 'Today · 1:15 PM local time',
      headline: 'Gluten-free menu board',
      lines: ['Flourless chocolate cake (6-inch) — ₱650', 'GF mango cheesecake slice — ₱180', 'Custom GF cake: 3 days\u2019 notice · 50% deposit'],
    }),
    'seed-ulsan-bus-proof.svg': proofSvg({
      from: '#5B2C83',
      to: '#2563A8',
      accent: '#F4B400',
      place: 'Taehwagang Station east exit · Ulsan',
      time: 'Weekday · 4:20 PM local time',
      headline: 'Bus 105 route board',
      lines: ['Stops at Platform 3, right outside the east exit', 'Runs every 16–20 min on weekdays', 'First 6:00 AM · Last 10:30 PM'],
    }),
    'seed-demo-proof.svg': proofSvg({
      from: '#6E3A9C',
      to: '#1D8A61',
      accent: '#F4B400',
      place: 'Sample proof photo · Demo Pioneer Mode',
      time: 'Submitted just now · demo sample',
      headline: 'Proof from the ground',
      lines: ['Location, time and details confirmed on site', 'Photo attached by a KYC-verified Pioneer', 'Sample image generated for the demo flow'],
    }),
  };
  for (const [name, svg] of Object.entries(assets)) {
    const file = path.join(uploadDir, name);
    if (!fs.existsSync(file)) fs.writeFileSync(file, svg.trim() + '\n', 'utf8');
  }
}
