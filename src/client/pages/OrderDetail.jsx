import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../lib/api.js';
import { formatDateTime, money, paymentMethodName, shortId, useDocumentTitle } from '../lib/format.js';
import { isFinal, useRefresh } from '../lib/tracking.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from '../components/Icon.jsx';
import { OrderTracker } from '../components/OrderTracker.jsx';
import { EmptyState, Loading, ProductImage, Status } from '../components/ui.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useShop();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useDocumentTitle('Track your order');
  useEffect(() => {
    setOrder(null);
    setError('');
    request(`/api/v1/orders/${id}`).then((data) => setOrder(data.order)).catch((err) => setError(err.message));
  }, [id]);
  useRefresh(() => {
    // A missed refresh is not worth an error: the page still shows the last known status.
    request(`/api/v1/orders/${id}`).then((data) => { if (data.order._id === id) setOrder(data.order); }).catch(() => {});
  }, Boolean(order) && !isFinal(order.orderStatus));
  if (error) return <div className="wrap page"><EmptyState page icon="alert" title="We couldn’t open this order" action={<Link className="btn btn-main" to="/orders">View my orders</Link>}>{error}</EmptyState></div>;
  if (!order) return <div className="wrap page"><Loading label="Loading order" /></div>;

  const mine = String(order.buyer?._id || order.buyer) === String(user._id || user.id);
  const back = mine ? ['/orders', 'My orders'] : user.role === 'admin' ? ['/admin/orders', 'Orders'] : ['/seller/orders', 'Seller orders'];
  const address = order.shippingAddress;
  return <div className="wrap page">
    <nav className="crumbs" aria-label="Breadcrumb"><Link to={back[0]}>{back[1]}</Link><Icon name="right" size={14} /><span>{shortId(order._id)}</span></nav>
    <div className="order-title"><h1>Order {shortId(order._id)}</h1><Status value={order.orderStatus} /><Status value={order.paymentStatus} prefix="Payment" /></div>
    <p className="muted">Placed {formatDateTime(order.createdAt)}</p>
    <OrderTracker order={order} />
    {order.paymentStatus === 'PENDING' && order.paymentMethod === 'esewa' && order.orderStatus !== 'CANCELLED' && mine && order.checkoutId && <p className="message message-note"><Icon name="wallet" size={20} /><span>This order still needs payment. <Link to={`/checkout/payments?checkoutId=${order.checkoutId}`}>Go to payment</Link></span></p>}
    <div className="split">
      <section>
        <h2>Items</h2>
        <ul className="line-items">{order.items.map((item) => <li key={item._id}>
          <span className="thumb thumb-large"><ProductImage src={item.product?.images?.[0]} sizes="96px" /></span>
          <span className="row-copy">{item.product?._id ? <Link to={`/products/${item.product._id}`}>{item.productName}</Link> : <strong>{item.productName}</strong>}<small>{item.quantity} × {money(item.price)}</small>{order.items.length > 1 && order.orderStatus !== 'CANCELLED' && <Status value={item.fulfillmentStatus} />}</span>
          <strong>{money(item.subtotal)}</strong>
        </li>)}</ul>
      </section>
      <aside className="summary">
        <h2>Summary</h2>
        <dl>
          <div><dt>Items</dt><dd>{money(order.subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{order.shippingCost ? money(order.shippingCost) : 'Free'}</dd></div>
          {order.discount > 0 && <div><dt>Discount</dt><dd>−{money(order.discount)}</dd></div>}
          <div className="summary-total"><dt>{order.paymentStatus === 'PAID' ? 'Total paid' : 'Total due'}</dt><dd>{money(order.total)}</dd></div>
        </dl>
        <h3>Payment</h3><p>{paymentMethodName(order.paymentMethod)}</p>
        <h3>Delivery address</h3>
        <address>{address.fullName}<br />{address.phone}<br />{address.addressLine1}{address.addressLine2 && <><br />{address.addressLine2}</>}<br />{[address.city, address.state, address.country].filter(Boolean).join(', ')}</address>
      </aside>
    </div>
  </div>;
}
