import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../lib/api.js';
import { money, originOf, plural, sentence } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Icon, categoryIcon } from './Icon.jsx';
import { Dialog, ProductImage } from './ui.jsx';

function SearchPanel({ onClose }) {
  const { categories } = useShop();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const term = query.trim();

  useEffect(() => {
    if (!term) { setResult(null); setError(''); return undefined; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      request(`/api/v1/products?${new URLSearchParams({ search: term, limit: '6' })}`, { signal: controller.signal })
        .then((data) => { setResult({ term, products: data.products || [], total: data.total || 0 }); setError(''); })
        .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [term]);

  const submit = (event) => {
    event.preventDefault();
    onClose();
    navigate(term ? `/shop?${new URLSearchParams({ search: term })}` : '/shop');
  };
  const matches = term ? categories.filter((category) => category.includes(term.toLowerCase())) : categories;

  return <div className="search" onClick={(event) => { if (event.target.closest('a')) onClose(); }}>
    <form role="search" onSubmit={submit}>
      <Icon name="search" />
      <input type="search" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What are you looking for?" aria-label="Search products" maxLength="100" enterKeyHint="search" />
      <button type="button" className="tool" onClick={onClose} aria-label="Close search"><Icon name="close" /></button>
    </form>
    <div className="search-results">
      {matches.length > 0 && <div className="chips">{matches.map((category) => <Link key={category} className="chip" to={`/shop?category=${encodeURIComponent(category)}`}><Icon name={categoryIcon(category)} size={18} />{sentence(category)}</Link>)}</div>}
      {error && <p className="message message-error" role="alert">{error}</p>}
      {result && <>
        <p className="sr-only" role="status">{plural(result.total, 'product')} found for {result.term}</p>
        {result.products.length ? <ul>{result.products.map((product) => <li key={product._id}><Link to={`/products/${product._id}`} state={{ preview: product }}>
          <span className="thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="56px" /></span>
          <span className="row-copy"><strong>{product.name}</strong><small>{originOf(product.location)}</small></span>
          <b>{money(product.price)}</b>
        </Link></li>)}</ul> : <p className="muted search-none">Nothing matches “{result.term}”. Try a shorter word or a category.</p>}
        {result.total > result.products.length && <Link className="text-link" to={`/shop?${new URLSearchParams({ search: result.term })}`}>See all {result.total} results<Icon name="arrow" size={18} /></Link>}
      </>}
    </div>
  </div>;
}

export function SearchDialog({ open, onClose }) {
  return <Dialog open={open} onClose={onClose} label="Search the shop" className="dialog-search"><SearchPanel onClose={onClose} /></Dialog>;
}
