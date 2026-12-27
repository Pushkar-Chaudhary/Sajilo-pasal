import { Link } from 'react-router-dom';
import { DELIVERY_FEE, FREE_DELIVERY_FROM, money, sentence } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Ridges } from './Ridges.jsx';

export function Footer() {
  const { categories, user } = useShop();
  return <footer className="footer">
    <Ridges />
    <div className="footer-body">
      <div className="wrap footer-grid">
        <div className="footer-lead">
          <p className="wordmark" lang="ne">सजिलो पसल</p>
          <p>An easy market for goods grown and made across Nepal, sold by the people behind them.</p>
        </div>
        <nav aria-label="Shop">
          <h2>Shop</h2>
          <Link to="/shop">Everything</Link>
          {categories.slice(0, 5).map((category) => <Link key={category} to={`/shop?category=${encodeURIComponent(category)}`}>{sentence(category)}</Link>)}
        </nav>
        <nav aria-label="Your account">
          <h2>Your account</h2>
          <Link to="/profile">Profile</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to={user?.role === 'seller' ? '/seller' : user ? '/profile' : '/register?role=seller'}>{user?.role === 'seller' ? 'Seller studio' : 'Sell on Sajilo Pasal'}</Link>
        </nav>
        <div>
          <h2>Delivery and payment</h2>
          <p>{money(DELIVERY_FEE)} per seller. Free when you spend {money(FREE_DELIVERY_FROM)} or more with one seller.</p>
          <p>Cash on delivery, or eSewa when every seller in your bag accepts it.</p>
        </div>
      </div>
      <p className="wrap footer-end">© {new Date().getFullYear()} Sajilo Pasal</p>
    </div>
  </footer>;
}
