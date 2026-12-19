import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview',
    body: [
      'Pi Local Quest ("the App", "we", "us") is a micro-quest and neighbourhood marketplace that lets KYC-verified Pi Network Pioneers post and complete small real-world and digital tasks for tiny Pi bounties, and buy or sell used goods and local skills through Pi escrow. This Privacy Policy explains what information we collect, why we collect it, and the choices you have.',
      'Pi Local Quest is an independent hackathon project submitted to the Pi Network "Pi Next" hackathon. It is not operated by, affiliated with, or endorsed by Pi Network or SocialChain.',
    ],
  },
  {
    id: 'collect',
    title: '2. Information We Collect',
    body: [
      'Pi account information: When you sign in inside Pi Browser through the Pi SDK (Pi.authenticate), we receive your Pi username, Pi user identifier (UID) and, if you use payments, payment identifiers and transaction IDs. We never receive your Pi passphrase, private keys, or your KYC identity documents — KYC verification is performed by Pi Network, and we only rely on the "KYC verified" status that Pi.authenticate requires.',
      'Quest and listing content: The title, description, category, region, language, reward or price amount and estimated time you enter when posting a quest or listing a used item or skill, the proof text, photo or image link you submit when completing a quest, and the buyer username, escrow transaction IDs and delivery confirmation recorded when a listing is bought, released or reviewed.',
      'Wallet and escrow records: A ledger of rewards locked in escrow, approvals, 5% platform fees, releases and transaction IDs, so both sides can see exactly what was paid and when.',
      'Technical data: Standard server logs (IP address, browser user agent, requested URL, timestamp) used for security and debugging, and a local identifier stored in your browser to remember your session.',
      'Demo Pioneer Mode: When the App is opened outside Pi Browser (for example during hackathon judging), no Pi account or payment data is collected. A demo Pioneer profile and simulated balances are stored only in the App database for demonstration.',
    ],
  },
  {
    id: 'use',
    title: '3. How We Use Information',
    body: [
      'To create and display your Pioneer profile, KYC-verified badge, trust score and quest history.',
      'To process escrow payments through the Pi Network payment flow (Pi.createPayment): for a quest, the reward is held when the quest is posted and released to the performing Pioneer (minus the 5% platform fee) when the requester approves the submitted proof; for a used item or skill listing, the buyer pays into escrow when they reserve it and the Pi is released to the seller (minus the 5% platform fee) when the buyer confirms delivery.',
      'To show quests in the public Quest Feed and let the right Pioneers find them by category, region and language.',
      'To prevent fraud and abuse — for example, ensuring only one submission per quest and that only the requester can approve and release escrow.',
      'To respond to support requests, investigate disputes and comply with applicable law.',
    ],
  },
  {
    id: 'pi',
    title: '4. Pi Network & Third-Party SDK',
    body: [
      'Inside Pi Browser the App loads the official Pi SDK from https://sdk.minepi.com/pi-sdk.js to authenticate your Pi account and to open the Pi payment sheet. Your use of Pi Network is also governed by Pi Network\'s own Terms of Service and Privacy Policy.',
      'Every payment is approved and completed through Pi\'s Server API using our server-side API key. The App never asks for and never stores your Pi passphrase or wallet private keys.',
      'We do not sell personal information and we do not use advertising trackers or third-party analytics.',
    ],
  },
  {
    id: 'sharing',
    title: '5. What Other Pioneers Can See',
    body: [
      'Public: Your Pi username, KYC-verified badge, trust score, completed and posted quest counts, country and rating appear next to quests and listings you post, and your username, trust score and proof (text and photo) are shown to the quest requester and on the completed quest page once approved.',
      'Quest and listing content (title, description, region, language, reward or price) is public on the Explore feed.',
      'Verified escrow reviews (star rating and comment) left after a completed quest or sale are shown on that transaction page together with the reviewer and reviewee usernames, and update the other Pioneer\'s public rating and trust score.',
      'Your Pi balance, earnings history, wallet ledger and any proof not yet approved are visible only to you (and, for submitted proof, to the requester who must review it).',
    ],
  },
  {
    id: 'storage',
    title: '6. Storage, Retention and Security',
    body: [
      'Quest, profile and ledger records are stored on our application server in a lightweight JSON database; uploaded proof images are stored on the same server in the uploads folder. Data is retained while the App is in operation, or until you ask us to delete it.',
      'We apply reasonable technical safeguards, including server-side validation and keeping the Pi Server API key private on the server. No method of transmission or storage is 100% secure, so please do not submit sensitive personal data (government IDs, financial account numbers, health records) as quest content or proof.',
      'This hackathon preview runs with a demonstration database; records may be reset when the demo environment is refreshed.',
    ],
  },
  {
    id: 'rights',
    title: '7. Your Choices and Rights',
    body: [
      'You can view and request correction or deletion of your profile, quests, uploaded proof images and ledger entries at any time by contacting us at the address below. We will respond within a reasonable period, typically 30 days.',
      'You may stop using the App at any time. Deleting your data does not automatically cancel payments already settled on the Pi blockchain, which are final and governed by Pi Network.',
      'Depending on your jurisdiction (for example under GDPR or CCPA), you may have additional rights to access, rectify, erase, restrict or object to the processing of your personal information, and to lodge a complaint with a local data protection authority.',
    ],
  },
  {
    id: 'children',
    title: '8. Children',
    body: [
      'The App is intended for adults who are eligible to hold a Pi Network account and complete Pi Network KYC. It is not directed to anyone under 18, and we do not knowingly collect personal information from children.',
    ],
  },
  {
    id: 'international',
    title: '9. International Use',
    body: [
      'Pi Local Quest is a global marketplace. Your information may be processed on servers located outside your country. By using the App you consent to the transfer and processing of your information as described in this policy.',
    ],
  },
  {
    id: 'changes',
    title: '10. Changes to This Policy',
    body: [
      'We may update this Privacy Policy as the App evolves. The "Last updated" date at the top shows when it changed. Significant changes will be highlighted in the App before they take effect.',
    ],
  },
  {
    id: 'contact',
    title: '11. Contact',
    body: [
      'Questions, privacy requests or data deletion requests: tg762762@gmail.com.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="page privacy-page">
      <div className="page-head">
        <Link to="/" className="back-link">
          <Icon name="back" size={16} /> Back
        </Link>
        <h1>Privacy Policy</h1>
        <p>Last updated: December 19, 2026 · Pi Local Quest v1.1</p>
      </div>

      <div className="privacy-intro card">
        <span className="privacy-icon">
          <Icon name="shield" size={22} />
        </span>
        <p>
          <strong>Plain-language summary:</strong> we collect only what the quest and marketplace
          needs — your Pi username, quest or listing content, proof, buyer/seller escrow records and
          reviews. KYC documents never reach us (Pi Network handles verification), we never ask for
          your Pi passphrase, and we never sell your data.
        </p>
      </div>

      <nav className="privacy-toc" aria-label="Policy sections">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`}>
            {s.title.replace(/^\d+\.\s*/, '')}
          </a>
        ))}
      </nav>

      <article className="privacy-body card">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id}>
            <h2>{s.title}</h2>
            {s.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </section>
        ))}
        <div className="privacy-foot">
          <strong>Trademark notice</strong>
          <p>
            Pi Local Quest is an independent project created for the Pi Network &ldquo;Pi Next&rdquo;
            hackathon. &ldquo;Pi&rdquo; and &ldquo;Pi Network&rdquo; are trademarks of their
            respective owner and are used only to describe compatibility. Our logo and brand assets
            are original works and do not use the official Pi logo.
          </p>
        </div>
      </article>

      <Link to="/terms" className="btn btn-ghost btn-block">
        <Icon name="doc" size={16} /> Read our Terms of Service
      </Link>
      <Link to="/" className="btn btn-primary btn-block">
        Back to Explore
      </Link>
    </div>
  );
}
