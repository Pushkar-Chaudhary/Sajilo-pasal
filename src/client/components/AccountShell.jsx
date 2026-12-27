import { Link, NavLink } from 'react-router-dom';
import { useActiveTab } from '../lib/motion.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from './Icon.jsx';

const LINKS = [['/profile', 'Profile', 'user'], ['/orders', 'My orders', 'receipt'], ['/wishlist', 'Wishlist', 'heart']];
const WORKSPACE = { seller: ['/seller', 'Seller studio', 'store'], admin: ['/admin', 'Admin', 'grid'] };

export function AccountShell({ children }) {
  const { user, logout } = useShop();
  const nav = useActiveTab();
  const work = WORKSPACE[user.role];
  return <div className="wrap page account">
    <nav ref={nav} className="side-nav" aria-label="Your account">
      {LINKS.map(([to, label, icon]) => <NavLink key={to} to={to}><Icon name={icon} size={20} />{label}</NavLink>)}
      {work && <Link to={work[0]}><Icon name={work[2]} size={20} />{work[1]}</Link>}
      <button type="button" onClick={logout}><Icon name="logout" size={20} />Log out</button>
    </nav>
    <div className="account-main">{children}</div>
  </div>;
}
