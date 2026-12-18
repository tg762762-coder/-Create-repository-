import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

export default function Header({ mode, config }) {
  return (
    <header className="app-header">
      <Link to="/" className="brand" aria-label="Pi Local Quest — home">
        <img src="/logo.png" alt="" className="brand-mark" width="34" height="34" />
        <span className="brand-text">
          <em>Pi</em> Local Quest
        </span>
      </Link>
      <div className="header-side">
        {mode === 'pi' ? (
          <span className="net-pill net-pi">
            <span className="net-dot" />
            Pi Browser{config?.sandbox ? ' · Testnet' : ''}
          </span>
        ) : (
          <span className="net-pill net-demo" title="Pi SDK features are simulated in this preview">
            <Icon name="sparkles" size={13} strokeWidth={2.2} />
            Demo Pioneer
          </span>
        )}
      </div>
    </header>
  );
}
