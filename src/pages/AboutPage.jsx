import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

const SECTIONS = [
  {
    id: 'what',
    title: '1. What Pi Local Quest Does',
    body: [
      'Pi Local Quest is a KYC-verified micro-quest and neighbourhood marketplace built on Pi Network for the "Pi Next" hackathon. Pioneers post small real-world or digital tasks (local checks, translations, photos, quick tasks), or list used goods and local skills for sale, and settle them with tiny Pi amounts protected by two-way escrow.',
      'Every deal can end with a Verified Escrow Review from the two parties, which updates the other Pioneer\'s public rating and trust score. Outside Pi Browser the App runs in Demo Pioneer Mode with simulated balances so anyone can try the full flow without spending real Pi.',
    ],
  },
  {
    id: 'escrow',
    title: '2. Escrow Architecture — U2A Payment',
    body: [
      'The App operates on the Pi SDK createPayment flow. When a quest is posted, or a listing is reserved, in Pi Browser, the reward or price is paid from the Pioneer\'s Pi wallet through Pi.createPayment — a User-to-App (U2A) payment to the App\'s Pi wallet — and approved and completed through Pi\'s Server API.',
      'The paid amount is recorded as held in escrow in the App\'s ledger. It is not released until the requester approves the submitted proof (quests) or the buyer confirms delivery (listings). No Pi moves at all when a listing is simply published; only the buyer funds escrow when reserving.',
    ],
  },
  {
    id: 'settlement',
    title: '3. Settlement Architecture — A2U Payout Policy',
    body: [
      'When escrow is released, the amount minus the 5% platform fee is credited to the other Pioneer\'s in-app balance and written to their wallet ledger with the fee breakdown and transaction ID.',
      'Paying that balance out to a Pioneer\'s Pi wallet is an App-to-User (A2U) payment. The App does not make automatic or instant A2U payouts. A2U settlement follows Pi Network\'s App-to-User payment policy and any approval required for the App, and is processed through a manual, operator-reviewed settlement procedure to the Pioneer\'s Pi wallet. Payout requests may require additional verification before they are sent.',
      'In-app balances are ledger credits only: they are not a bank deposit, e-money or interest-bearing account, and they are redeemable outside the App only through this settlement procedure. Demo Pioneer Mode balances are simulated and are never settled.',
    ],
  },
  {
    id: 'policies',
    title: '4. Policies and Contact',
    body: [
      'Our Privacy Policy explains what data the App receives through Pi.authenticate and how it is used. Our Terms of Service set out eligibility, escrow, the 5% platform fee, prohibited conduct, disputes and liability. Questions or payout requests: tg762762@gmail.com.',
    ],
  },
];

export default function AboutPage() {
  return (
    <div className="page privacy-page">
      <div className="page-head">
        <Link to="/" className="back-link">
          <Icon name="back" size={16} /> Back
        </Link>
        <h1>About Pi Local Quest</h1>
        <p>Info · Escrow &amp; settlement architecture · Pi Local Quest v1.2</p>
      </div>

      <div className="privacy-intro card">
        <span className="privacy-icon">
          <Icon name="info" size={22} />
        </span>
        <p>
          <strong>Plain-language summary:</strong> payments are collected through the Pi SDK{' '}
          <strong>createPayment</strong> flow (U2A) and held in escrow until you approve the work
          or confirm delivery. Payouts back to a Pioneer&apos;s Pi wallet are App-to-User (A2U)
          payments and follow Pi Network&apos;s A2U policy through a manual, operator-reviewed
          settlement procedure — not an automatic transfer.
        </p>
      </div>

      <nav className="privacy-toc" aria-label="About sections">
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

      <Link to="/privacy" className="btn btn-ghost btn-block">
        <Icon name="shield" size={16} /> Read our Privacy Policy
      </Link>
      <Link to="/terms" className="btn btn-ghost btn-block">
        <Icon name="doc" size={16} /> Read our Terms of Service
      </Link>
      <Link to="/" className="btn btn-primary btn-block">
        Back to Explore
      </Link>
    </div>
  );
}
