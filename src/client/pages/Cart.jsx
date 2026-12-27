import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request, send } from '../lib/api.js';
import { FREE_DELIVERY_FROM, groupBySeller, money, plural, useDocumentTitle } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from '../components/Icon.jsx';
import { EmptyState, Loading, Message, ProductImage, QuantityStepper, ShopLink } from '../components/ui.jsx';

export const isListed = (product) => product.isActive !== false && product.sellerModeActive !== false;

export default function Cart() {
  const { setCartCount } = useShop();
  const [cart, setCart] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useDocumentTitle('Your bag');

  const refresh = async () => {
    const { cart: rows = [] } = await request('/api/v1/users/cart');
    setCart(rows.filter((row) => row.product));
    setCartCount(rows.reduce((sum, row) => sum + row.quantity, 0));
  };
  const load = () => { setError(''); refresh().catch((err) => setError(err.message)); };
  useEffect(load, []);

  const update = async (id, quantity) => {
    setBusy(id);
    setError('');
    try {
      if (quantity < 1) await send(`/api/v1/users/cart/${id}`, 'DELETE');
      else await send(`/api/v1/users/cart/${id}`, 'PUT', { quantity });
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  if (!cart) return <div className="wrap page"><h1>Your bag</h1>{error ? <EmptyState icon="alert" title="We couldn’t load your bag" action={<button type="button" className="btn btn-main" onClick={load}>Try again</button>}>{error}</EmptyState> : <Loading label="Loading your bag" />}</div>;
  if (!cart.length) return <div className="wrap page"><h1>Your bag</h1><Message>{error}</Message><EmptyState icon="bag" title="Nothing in here yet" action={<ShopLink />}>Add something from the shop and it will wait for you here.</EmptyState></div>;

  const groups = groupBySeller(cart);
  const subtotal = groups.reduce((sum, group) => sum + group.subtotal, 0);
  const delivery = groups.reduce((sum, group) => sum + group.delivery, 0);
  const blocked = cart.some(({ product, quantity }) => !isListed(product) || product.stock < quantity);

  return <div className="wrap page">
    <h1>Your bag</h1>
    <Message>{error}</Message>
    <div className="split">
      <div className="bag-groups">
        {groups.map((group) => <section key={group.id} className="bag-group" aria-label={`Items from ${group.name}`}>
          <header>
            <h2><Icon name="store" size={20} />{group.name}</h2>
            <p>{group.delivery ? `${money(FREE_DELIVERY_FROM - group.subtotal)} more for free delivery` : 'Free delivery'}</p>
            <span className="meter" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, group.subtotal / FREE_DELIVERY_FROM)})` }} /></span>
          </header>
          <ul>{group.rows.map(({ product, quantity }) => {
            const listed = isListed(product);
            const short = listed && product.stock < quantity;
            return <li key={product._id} className={`bag-item${busy === product._id ? ' is-stale' : ''}`}>
              <Link to={`/products/${product._id}`} className="thumb thumb-large" tabIndex={-1} aria-hidden="true"><ProductImage src={product.images?.[0]} sizes="96px" /></Link>
              <div className="row-copy">
                <Link to={`/products/${product._id}`}>{product.name}</Link>
                <small>{money(product.price)} each</small>
                {(!listed || product.stock <= 0) ? <small className="bad">No longer available. Remove it to check out.</small> : short && <small className="bad">Only {product.stock} left. Lower the quantity to check out.</small>}
              </div>
              <strong className="bag-price">{money(product.price * quantity)}</strong>
              <div className="bag-controls">
                <QuantityStepper value={quantity} max={Math.min(product.stock || 1, 99)} label={`Quantity for ${product.name}`} onCommit={(next) => update(product._id, next)} disabled={Boolean(busy) || !listed} />
                <button type="button" className="text-link" disabled={Boolean(busy)} onClick={() => update(product._id, 0)} aria-label={`Remove ${product.name}`}>Remove</button>
              </div>
            </li>;
          })}</ul>
        </section>)}
      </div>
      <aside className="summary" aria-label="Order summary">
        <h2>Summary</h2>
        <dl>
          <div><dt>Items</dt><dd>{money(subtotal)}</dd></div>
          <div><dt>Delivery from {plural(groups.length, 'seller')}</dt><dd>{delivery ? money(delivery) : 'Free'}</dd></div>
          <div className="summary-total"><dt>Total</dt><dd>{money(subtotal + delivery)}</dd></div>
        </dl>
        {blocked ? <><button type="button" className="btn btn-main btn-large" disabled>Continue to checkout</button><p className="bad">Fix the items marked in red to continue.</p></>
          : <Link className="btn btn-main btn-large" to="/checkout">Continue to checkout</Link>}
        <Link to="/shop" className="text-link">Keep shopping</Link>
      </aside>
    </div>
  </div>;
}
