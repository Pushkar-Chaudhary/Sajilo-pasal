import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createCheckoutKey, request, send } from '../lib/api.js';
import { formValues, groupBySeller, money, plural, useDocumentTitle } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from '../components/Icon.jsx';
import { EmptyState, Field, Loading, Message, ProductImage, SelectField, ShopLink } from '../components/ui.jsx';
import { isListed } from './Cart.jsx';

export default function Checkout() {
  const { user, provinces, setCartCount } = useShop();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // One key per checkout page visit; retries reuse it so the server can
  // reject duplicate submissions of the same checkout.
  const checkoutKey = useRef(createCheckoutKey());
  useDocumentTitle('Checkout');

  const load = () => {
    setError('');
    request('/api/v1/users/cart')
      .then(({ cart: rows = [] }) => setCart(rows.filter((row) => row.product)))
      .catch((err) => setError(err.message));
  };
  useEffect(load, []);

  if (!cart) return <div className="wrap page"><h1>Checkout</h1>{error ? <EmptyState icon="alert" title="We couldn’t load your bag" action={<button type="button" className="btn btn-main" onClick={load}>Try again</button>}>{error}</EmptyState> : <Loading label="Loading your bag" />}</div>;
  if (!cart.length) return <div className="wrap page"><h1>Checkout</h1><EmptyState icon="bag" title="Your bag is empty" action={<ShopLink />}>Add something first, then come back to check out.</EmptyState></div>;

  const groups = groupBySeller(cart);
  const total = groups.reduce((sum, group) => sum + group.total, 0);
  const canPayOnline = cart.every(({ product }) => Boolean(product.seller?.paymentSettings?.esewa?.merchantCode));
  const method = canPayOnline ? paymentMethod : 'cash_on_delivery';
  const blocked = cart.some(({ product, quantity }) => !isListed(product) || product.stock < quantity);

  const placeOrders = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    const { payment, ...shippingAddress } = formValues(event.currentTarget);
    try {
      const { checkoutId } = await send('/api/v1/orders', 'POST', {
        items: cart.map(({ product, quantity }) => ({ productId: product._id, quantity })),
        shippingAddress,
        paymentMethod: method,
        checkoutId: checkoutKey.current
      });
      setCartCount(0);
      navigate(`/checkout/payments?checkoutId=${checkoutId}&status=${method === 'esewa' ? 'ready' : 'created'}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return <div className="wrap page">
    <h1>Checkout</h1>
    <form className="split" onSubmit={placeOrders}>
      <div className="checkout">
        <section>
          <h2>Where should it go?</h2>
          <div className="form-grid">
            <Field label="Full name" name="fullName" defaultValue={user.name} required autoComplete="name" maxLength="160" />
            <Field label="Phone number" name="phone" type="tel" defaultValue={user.phone || ''} required autoComplete="tel" maxLength="20" hint="The seller may call to arrange delivery." />
            <Field wide label="Address" name="addressLine1" defaultValue={user.address || ''} required autoComplete="address-line1" maxLength="160" placeholder="Tole, street, house number" />
            <Field wide label="Landmark or extra detail (optional)" name="addressLine2" autoComplete="address-line2" maxLength="160" />
            <Field label="City or municipality" name="city" required autoComplete="address-level2" maxLength="160" />
            <SelectField label="Province" name="state" defaultValue="" required autoComplete="address-level1" placeholder="Choose a province" options={provinces} key={provinces.length} />
            <input type="hidden" name="country" value="Nepal" />
          </div>
          <p className="muted">Delivery is available within Nepal only.</p>
        </section>
        <section>
          <h2>How would you like to pay?</h2>
          <div className="choices" role="radiogroup" aria-label="Payment method">
            <label className="choice"><input type="radio" name="payment" value="cash_on_delivery" checked={method === 'cash_on_delivery'} onChange={() => setPaymentMethod('cash_on_delivery')} /><Icon name="cash" size={26} /><span><strong>Cash on delivery</strong><small>Pay in cash when your order arrives.</small></span></label>
            <label className={`choice${canPayOnline ? '' : ' is-disabled'}`}><input type="radio" name="payment" value="esewa" disabled={!canPayOnline} checked={method === 'esewa'} onChange={() => setPaymentMethod('esewa')} /><Icon name="wallet" size={26} /><span><strong>eSewa</strong><small>{canPayOnline ? 'Pay each seller directly. You’ll do this on the next screen.' : `Not available for this bag, because ${groups.length > 1 ? 'a seller hasn’t' : 'the seller hasn’t'} connected eSewa.`}</small></span></label>
          </div>
        </section>
      </div>
      <aside className="summary" aria-label="Order summary">
        <h2>{groups.length > 1 ? `${plural(groups.length, 'order')}, one per seller` : 'Your order'}</h2>
        {groups.map((group) => <div key={group.id} className="summary-group">
          <h3>{group.name}</h3>
          <ul>{group.rows.map(({ product, quantity }) => <li key={product._id}><span className="thumb"><ProductImage src={product.images?.[0]} sizes="56px" /></span><span className="row-copy"><span>{product.name}</span><small>Qty {quantity}</small></span><span>{money(product.price * quantity)}</span></li>)}</ul>
          <dl><div><dt>Delivery</dt><dd>{group.delivery ? money(group.delivery) : 'Free'}</dd></div></dl>
        </div>)}
        <dl><div className="summary-total"><dt>Total</dt><dd>{money(total)}</dd></div></dl>
        <Message>{error}</Message>
        {blocked && <p className="bad">Something in your bag is out of stock. <Link to="/cart">Review your bag</Link></p>}
        <button className="btn btn-main btn-large" disabled={loading || blocked}>{loading ? 'Placing your order…' : method === 'esewa' ? 'Continue to eSewa' : `Place order for ${money(total)}`}</button>
        <small className="muted">Prices and stock are checked again when you place the order.</small>
      </aside>
    </form>
  </div>;
}
