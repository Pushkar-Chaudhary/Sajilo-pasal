import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { loadCatalogSnapshot } from '../lib/api.js';
import { plural, sentence, westToEast } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from './Icon.jsx';
import { SearchDialog } from './SearchDialog.jsx';
import { ProductImage } from './ui.jsx';

export function Brand() {
  return <Link to="/" className="brand" aria-label="Sajilo Pasal home">
    <img src="/images/sajilo-pasal-mark-176.webp" alt="" width="52" height="44" />
    <span>Sajilo Pasal</span>
  </Link>;
}

const BUDGETS = [200, 500, 1000];

function ShopMenu({ onClose }) {
  const { categories, provinces } = useShop();
  const [covers, setCovers] = useState({});
  useEffect(() => {
    let active = true;
    loadCatalogSnapshot().then(({ products = [] }) => {
      if (!active) return;
      const next = {};
      for (const product of products) if (!next[product.category] && product.images?.[0]) next[product.category] = product.images[0];
      setCovers(next);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <div className="menu" id="shop-menu" onClick={(event) => { if (event.target.closest('a')) onClose(); }}>
    <div className="wrap menu-inner">
      <div>
        <h2>Categories</h2>
        <ul className="menu-categories">
          {categories.map((category) => <li key={category}><Link to={`/shop?category=${encodeURIComponent(category)}`}>
            <span className="menu-thumb"><ProductImage src={covers[category]} category={category} sizes="56px" /></span>{sentence(category)}
          </Link></li>)}
        </ul>
      </div>
      <div>
        <h2>Provinces</h2>
        <ul className="menu-list">
          {westToEast(provinces).map((province) => <li key={province}><Link to={`/shop?province=${encodeURIComponent(province)}`}>{province}</Link></li>)}
        </ul>
      </div>
      <div>
        <h2>Budget</h2>
        <ul className="menu-list">
          {BUDGETS.map((limit) => <li key={limit}><Link to={`/shop?maxPrice=${limit}&sort=priceLow`}>Under Rs. {limit.toLocaleString('en-IN')}</Link></li>)}
          <li><Link to="/shop"><strong>Everything in the shop</strong></Link></li>
        </ul>
      </div>
    </div>
  </div>;
}

export function Header() {
  const { user, cartCount, saved, logout } = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const header = useRef(null);
  const menuButton = useRef(null);
  const { key } = useLocation();

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [key]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    const onPress = (event) => { if (!header.current.contains(event.target)) setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target.closest?.('input, textarea, select, dialog, [contenteditable]')) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return <header className="header" ref={header}>
    <div className="wrap header-row">
      <Brand />
      <nav className="header-nav" aria-label="Main">
        <button type="button" ref={menuButton} aria-expanded={menuOpen} aria-controls="shop-menu" onClick={() => setMenuOpen((open) => !open)}>Shop<Icon name="chevron" size={18} /></button>
        <Link to="/#meal-planner">Meal ideas</Link>
        {user?.role === 'seller' && <NavLink to="/seller">Seller studio</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <button type="button" className="search-open" onClick={() => setSearchOpen(true)} aria-label="Search the shop" aria-keyshortcuts="/">
        <Icon name="search" size={20} /><span>Search rice, tea, honey</span><kbd aria-hidden="true">/</kbd>
      </button>
      <div className="header-tools">
        {user ? <>
          <NavLink to="/orders" className="tool tool-text hide-small">My orders</NavLink>
          <NavLink to="/wishlist" className="tool hide-small" aria-label={`Wishlist, ${plural(saved.size, 'item')}`}><Icon name="heart" />{saved.size > 0 && <b className="dot">{saved.size}</b>}</NavLink>
          <NavLink to="/profile" className="tool hide-small" aria-label={`Profile, signed in as ${user.name}`}><Icon name="user" /></NavLink>
          <button type="button" className="tool hide-small" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" /></button>
        </> : <>
          <Link to="/login" className="tool tool-text">Log in</Link>
          <Link to="/register" className="btn btn-main btn-small hide-small">Create account</Link>
        </>}
        <NavLink to="/cart" className="tool tool-bag" data-bag aria-label={`Bag, ${plural(cartCount, 'item')}`}><Icon name="bag" />{cartCount > 0 && <b className="dot" key={cartCount}>{cartCount}</b>}</NavLink>
      </div>
    </div>
    {menuOpen && <ShopMenu onClose={() => setMenuOpen(false)} />}
    <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
  </header>;
}

export function TabBar() {
  const { user } = useShop();
  return <nav className="tabbar" aria-label="Quick navigation">
    <NavLink to="/" end><Icon name="home" />Home</NavLink>
    <NavLink to="/shop"><Icon name="grid" />Shop</NavLink>
    <NavLink to="/wishlist"><Icon name="heart" />Saved</NavLink>
    <NavLink to="/orders"><Icon name="receipt" />Orders</NavLink>
    <NavLink to={user ? '/profile' : '/login'}><Icon name="user" />{user ? 'Profile' : 'Log in'}</NavLink>
  </nav>;
}
