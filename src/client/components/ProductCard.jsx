import { useState } from 'react';
import { Link, useViewTransitionState } from 'react-router-dom';
import { money, originOf } from '../lib/format.js';
import { useTilt } from '../lib/motion.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from './Icon.jsx';
import { ProductImage } from './ui.jsx';

export function SaveButton({ product, label = false }) {
  const { saved, toggleSaved } = useShop();
  const isSaved = saved.has(String(product._id));
  return <button
    type="button"
    className={`save${isSaved ? ' is-saved' : ''}${label ? ' save-wide' : ''}`}
    aria-pressed={isSaved}
    aria-label={`Save ${product.name} to your wishlist`}
    onClick={() => toggleSaved(product)}
  >
    <Icon name="heart" size={20} filled={isSaved} />{label && <span>{isSaved ? 'Saved' : 'Save'}</span>}
  </button>;
}

export function AddButton({ product, quantity = 1, className = 'btn btn-main', children = 'Add to bag' }) {
  const { addToBag } = useShop();
  const [state, setState] = useState('idle');
  const add = async (event) => {
    const source = event.currentTarget;
    setState('busy');
    const added = await addToBag(product, { quantity, source });
    setState(added ? 'added' : 'idle');
    if (added) window.setTimeout(() => setState('idle'), 1600);
  };
  return <button type="button" className={className} disabled={product.stock <= 0 || state === 'busy'} onClick={add} aria-label={`Add ${product.name} to bag`}>
    {state === 'added' ? <><Icon name="check" size={18} />Added</> : children}
  </button>;
}

export function StockTag({ stock }) {
  if (stock <= 0) return <span className="tag tag-out">Sold out</span>;
  if (stock <= 5) return <span className="tag">Only {stock} left</span>;
  return null;
}

export function ProductCard({ product, eager = false }) {
  const { buyNow } = useShop();
  const tilt = useTilt();
  const href = `/products/${product._id}`;
  const opening = useViewTransitionState(href);
  const origin = originOf(product.location);
  return <article className="card" data-product={product._id}>
    <div className="card-photo" {...tilt}>
      <Link to={href} state={{ preview: product }} viewTransition className="card-tilt" tabIndex={-1} aria-hidden="true" style={opening ? { viewTransitionName: 'product-photo' } : undefined}>
        <ProductImage src={product.images?.[0]} category={product.category} eager={eager} sizes="(max-width: 700px) 46vw, (max-width: 1100px) 30vw, 300px" />
      </Link>
      <StockTag stock={product.stock} />
      <SaveButton product={product} />
    </div>
    <div className="card-body">
      {origin && <p className="origin"><Icon name="pin" size={15} />{origin}</p>}
      <h3><Link to={href} state={{ preview: product }} viewTransition>{product.name}</Link></h3>
      <p className="price">{money(product.price)}</p>
    </div>
    <div className="card-actions">
      <AddButton product={product} />
      <button type="button" className="btn btn-line" disabled={product.stock <= 0} onClick={() => buyNow(product)} aria-label={`Buy ${product.name} now`}>Buy now</button>
    </div>
  </article>;
}

export function ProductGrid({ products, eagerCount = 0 }) {
  return <div className="grid">{products.map((product, index) => <ProductCard key={product._id} product={product} eager={index < eagerCount} />)}</div>;
}

export function GridSkeleton({ count = 8 }) {
  return <div className="grid" role="status">
    <span className="sr-only">Loading products…</span>
    {Array.from({ length: count }, (_, index) => <div className="card card-bone" key={index} aria-hidden="true"><span className="bone bone-photo" /><span className="bone bone-line" /><span className="bone bone-line short" /></div>)}
  </div>;
}
