import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const SECTIONS = [
  {
    id: 'overview',
    title: '1. Overview and Acceptance',
    body: [
      'Pi Local Quest ("the App", "we", "us", "our") is a micro-quest and neighbourhood marketplace that lets KYC-verified Pi Network Pioneers post and complete small real-world and digital tasks for tiny Pi bounties, and buy or sell used goods and local skills through Pi escrow. These Terms of Service ("Terms") govern your access to and use of the App, including its website, web app inside Pi Browser, and related services.',
      'By accessing or using the App you agree to be bound by these Terms and by our Privacy Policy. If you do not agree, do not use the App.',
      'Pi Local Quest is an independent hackathon project submitted to the Pi Network "Pi Next" hackathon. It is not operated by, affiliated with, or endorsed by Pi Network or SocialChain.',
      'A plain-language overview of the escrow and settlement architecture is also available on the About page (/about).',
    ],
  },
  {
    id: 'eligibility',
    title: '2. Eligibility',
    body: [
      'You must be at least 18 years old and eligible to hold a Pi Network account and complete Pi Network KYC. The App relies on the "KYC verified" status returned through Pi.authenticate; we never receive or review your identity documents.',
      'You may use the App only in compliance with the laws and regulations that apply to you. You are responsible for any local licensing, tax or reporting obligations that arise from quests you post, complete, or items and skills you sell.',
    ],
  },
  {
    id: 'service',
    title: '3. The Service',
    body: [
      'Quest types and listings. The App supports: (a) micro-quests & help requests (local checks, translation, photos, quick tasks); (b) used goods listings; and (c) skills & talent listings. Sellers of used goods and skills may post a listing for free; payment is only taken from the buyer when a listing is reserved.',
      'Escrow. When a quest is posted, the reward is locked in escrow from the requester\'s Pi balance. When a listing is reserved, the price is locked in escrow from the buyer\'s Pi balance. Funds are released only after the requester approves submitted proof (for quests) or the buyer confirms delivery (for listings).',
      'Payment architecture (U2A escrow). The App operates on the Pi SDK createPayment flow. When you fund a quest or reserve a listing in Pi Browser, your Pi is paid from your Pi wallet through Pi.createPayment — a User-to-App (U2A) payment to the App\'s Pi wallet — and approved and completed through Pi\'s Server API. The amount is recorded as held in escrow in the App\'s ledger until release. Demo Pioneer Mode simulates this step and moves no real Pi.',
      'Settlement architecture (A2U payout policy). When escrow is released, the amount minus the 5% platform fee is credited to the other Pioneer\'s in-app balance. Paying that balance out to a Pioneer\'s Pi wallet is an App-to-User (A2U) payment. The App does not make automatic or instant A2U payouts: A2U settlement is carried out only in compliance with Pi Network\'s App-to-User payment policy and any approval required for the App, and is processed through a manual, operator-reviewed settlement procedure to the Pioneer\'s Pi wallet. Payout requests may require additional verification. In-app balances are ledger credits, are not a bank deposit or e-money, do not bear interest, and are redeemable outside the App only through this settlement procedure.',
      'Platform fee. A 5% platform fee is deducted from the amount released from escrow. For example, an 8.5 π sale releases 8.07 π to the seller, with a 0.43 π platform fee. The fee breakdown is shown before you confirm a payment and on the receipt.',
      'Verified escrow reviews. After a completed quest or sale, the two parties may leave a star rating and comment. Reviews must reflect genuine firsthand experience and update the other Pioneer\'s public rating and trust score.',
      'Demo Pioneer Mode. Outside Pi Browser the App runs with a demonstration profile and simulated balances so judges and visitors can try the full flow. Demo balances are not real Pi and carry no value.',
    ],
  },
  {
    id: 'accounts',
    title: '4. Accounts and Pi Wallet',
    body: [
      'You sign in with your Pi Network account through the official Pi SDK (Pi.authenticate). You are responsible for the security of your Pi account and Pi wallet. The App never asks for and never stores your Pi passphrase, private keys, or KYC documents.',
      'Payments are initiated through the Pi payment flow (Pi.createPayment) and approved and completed through Pi\'s Server API. All Pi transactions settled on the Pi blockchain are final and cannot be reversed by us. You are solely responsible for confirming the recipient, amount and details before approving a payment.',
      'You must not use another Pioneer\'s account without permission, create multiple accounts to abuse rewards or promotions, or attempt to interfere with the App\'s escrow, payment or review systems.',
    ],
  },
  {
    id: 'conduct',
    title: '5. User Content and Prohibited Conduct',
    body: [
      'You retain ownership of the quests, listings, text, photos and other content you submit ("User Content"). By posting User Content you grant us a non-exclusive, worldwide, royalty-free licence to host, display and process it as needed to operate the App, including showing quests and listings on the public Explore feed and proof to the requester for review.',
      'You agree not to post or submit content that: is unlawful, fraudulent, misleading or deceptive; infringes intellectual property, privacy or other rights; involves illegal goods or services, weapons, drugs, stolen items, or adult or sexually explicit material; contains malware or phishing links; or includes sensitive personal data (government IDs, financial account numbers, health records) as quest content or proof.',
      'You also agree not to: harass, threaten or discriminate against other Pioneers; manipulate reviews, trust scores or ratings; circumvent escrow or the platform fee by arranging off-platform payments for transactions started on the App; scrape or overload the App; or impersonate any person or entity.',
      'We may remove content, restrict features, or suspend or terminate access if we reasonably believe content or conduct violates these Terms or harms other users. Where possible we will give notice and an explanation.',
    ],
  },
  {
    id: 'disputes',
    title: '6. Disputes Between Users',
    body: [
      'Quests, sales and skill bookings are arrangements between Pioneers. We are a platform and are not a party to those arrangements, do not supervise or guarantee the work, goods, skills or delivery, and do not act as an agent or escrow agent in any legal sense beyond operating the App\'s payment flow.',
      'If a quest or sale goes wrong, the parties should first try to resolve it between themselves using the App\'s messages, proof and transaction records. You can contact us at the address below and we may, at our discretion, review transaction records or pause an escrow release while we look into a reported problem. We are not obligated to resolve disputes or to compensate either party.',
      'Escrow amounts that have already been released and settled on the Pi blockchain are final. Do not complete a delivery confirmation unless you have received the item, service or proof you agreed to.',
    ],
  },
  {
    id: 'disclaimers',
    title: '7. Disclaimers and Limitation of Liability',
    body: [
      'The App is provided "as is" and "as available", without warranties of any kind, whether express or implied, including merchantability, fitness for a particular purpose, non-infringement, or uninterrupted or error-free operation. We do not warrant that we will detect every fraudulent or unlawful post, or that the App will be available at all times.',
      'To the fullest extent permitted by law, we and the contributors to this hackathon project are not liable for any indirect, incidental, special, consequential or punitive damages, or for any loss of profits, data, Pi or digital assets, arising out of or related to your use of the App, whether based on warranty, contract, tort or any other legal theory.',
      'To the fullest extent permitted by law, our total aggregate liability for any claim arising out of or relating to the App is limited to the larger of (a) the total platform fees we actually received from you for the transaction giving rise to the claim, or (b) 50 Pi. Nothing in these Terms excludes liability that cannot be excluded under applicable law.',
      'This hackathon preview runs with a demonstration database; records may be reset when the demo environment is refreshed. You are responsible for keeping your own copies of transaction IDs and receipts.',
    ],
  },
  {
    id: 'indemnity',
    title: '8. Indemnity',
    body: [
      'You agree to indemnify and hold harmless Pi Local Quest and its contributors from any claims, damages, losses and expenses (including reasonable legal fees) arising out of your User Content, your use of the App, or your breach of these Terms or applicable law.',
    ],
  },
  {
    id: 'termination',
    title: '9. Suspension and Termination',
    body: [
      'You may stop using the App at any time. We may suspend or terminate your access, remove content or cancel open listings if we reasonably believe you have violated these Terms, created risk for other users, or where required by law. Blockchain transactions already settled are not affected by termination.',
      'You can request deletion of your profile, quests, listings, uploaded proof images and ledger entries at any time by contacting us at the address below, subject to records we must keep for legal or fraud-prevention reasons.',
    ],
  },
  {
    id: 'changes',
    title: '10. Changes to These Terms',
    body: [
      'We may update these Terms as the App evolves. The "Last updated" date at the top shows when they changed. Significant changes will be highlighted in the App before they take effect. Continuing to use the App after changes take effect means you accept the updated Terms.',
    ],
  },
  {
    id: 'general',
    title: '11. General',
    body: [
      'If any provision of these Terms is found unenforceable, the remaining provisions remain in full force. Our failure to enforce a provision is not a waiver. These Terms, together with the Privacy Policy, are the entire agreement between you and us about the App.',
      'These Terms are governed by the laws of the Republic of Korea, without regard to conflict-of-law rules, and the courts located there will have jurisdiction over any dispute, except where consumer protection law of your country of residence requires otherwise.',
      'Pi Network\'s own Terms of Service and Privacy Policy also apply to your use of Pi Network, your Pi account and the Pi SDK.',
    ],
  },
  {
    id: 'contact',
    title: '12. Contact',
    body: [
      'Questions about these Terms, reports of misuse, or account deletion requests: tg762762@gmail.com.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="page privacy-page">
      <div className="page-head">
        <Link to="/" className="back-link">
          <Icon name="back" size={16} /> Back
        </Link>
        <h1>Terms of Service</h1>
        <p>Last updated: December 20, 2026 · Pi Local Quest v1.2</p>
      </div>

      <div className="privacy-intro card">
        <span className="privacy-icon">
          <Icon name="doc" size={22} />
        </span>
        <p>
          <strong>Plain-language summary:</strong> use Pi Local Quest honestly and only for legal
          local quests and marketplace trades. Payments are collected through the Pi SDK
          createPayment flow (U2A) and held in escrow until you approve the work or confirm
          delivery; payouts back to a Pioneer&apos;s Pi wallet are App-to-User (A2U) payments made
          under Pi Network&apos;s A2U policy through a manual, operator-reviewed settlement
          procedure. A 5% platform fee applies when funds are released. We never ask for your Pi
          passphrase, and Pi payments settled on the blockchain are final.
        </p>
      </div>

      <nav className="privacy-toc" aria-label="Terms sections">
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

      <Link to="/about" className="btn btn-ghost btn-block">
        <Icon name="info" size={16} /> Read About &amp; How It Works
      </Link>
      <Link to="/privacy" className="btn btn-ghost btn-block">
        <Icon name="shield" size={16} /> Read our Privacy Policy
      </Link>
      <Link to="/" className="btn btn-primary btn-block">
        Back to Explore
      </Link>
    </div>
  );
}
