import { NavLink, Link, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';

export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <NavLink to="/" end className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
        <Icon name="home" size={22} />
        <span>Explore</span>
      </NavLink>

      <Link to="/post" className={`nav-post${pathname === '/post' ? ' active' : ''}`} aria-label="Post a quest">
        <span className="nav-fab">
          <Icon name="plus" size={26} strokeWidth={2.6} />
        </span>
        <span className="nav-post-label">Post</span>
      </Link>

      <NavLink to="/wallet" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
        <Icon name="wallet" size={22} />
        <span>Wallet</span>
      </NavLink>
    </nav>
  );
}
