import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { request, send, submitPaymentForm } from '../lib/api.js';
import { money, useDocumentTitle } from '../lib/format.js';
import { Icon } from '../components/Icon.jsx';
import { EmptyState, Loading, Message, ShopLink, Status } from '../components/ui.jsx';

export default function CheckoutPayments() {
  const [params] = useSearchParams();
  const checkoutId = params.get('checkoutId');
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [payingOrderId, setPayingOrderId] = useState('');
  useDocumentTitle('Seller payments');

  const load = () => {
    if (!checkoutId) {
      setError('The checkout reference is missing from this link.');
      setLoading(false);
      return;
    }
    setLoading(true);
    request(`/api/v1/orders/checkout/${checkoutId}`)
      .then(({ orders: rows = [] }) => { setOrders(rows); setError(''); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, [checkoutId]);

  const startPayment = async (orderId) => {
    setPayingOrderId(orderId);
    setError('');
    try {
      submitPaymentForm(await send('/api/v1/payments/esewa/initiate', 'POST', { orderId }));
    } catch (err) {
      setError(err.message);
      setPayingOrderId('');
    }
  };

  if (!orders.length) return <div className="wrap page narrow">{loading ? <Loading label="Loading your orders" /> : <EmptyState page icon="alert" title="We couldn’t find this checkout" action={<ShopLink>Back to the shop</ShopLink>}>{error}</EmptyState>}</div>;

  const isCash = orders[0].paymentMethod === 'cash_on_delivery';
  const allPaid = orders.every((order) => order.paymentStatus === 'PAID');
  const done = isCash || allPaid;
  const nextPayment = orders.find((order) => order.canPay);
  const paymentInProgress = orders.some((order) => order.paymentStarted && order.paymentStatus === 'PENDING');
  return <div className="wrap page narrow result">
    {done && <span className="result-mark" aria-hidden="true"><Icon name="check" size={46} /></span>}
    <h1>{isCash ? 'Order placed' : allPaid ? 'Paid and confirmed' : 'Pay each seller'}</h1>
    <p className="lead">{isCash ? 'Keep cash ready. Each seller will deliver their own part of your order.' : allPaid ? 'Every seller payment has been verified.' : 'Your money goes straight to each seller. Pay one at a time; eSewa brings you back here after each payment.'}</p>
    {params.get('status') === 'pending' && !allPaid && <Message tone="note">That payment isn’t confirmed yet. Check its status below before paying again.</Message>}
    <Message>{error}</Message>
    <ul className="pay-list">{orders.map((order) => <li key={order._id}>
      <div className="row-copy"><strong>{order.sellerName}</strong><small>{money(order.total)}</small></div>
      <Status value={isCash ? order.orderStatus : order.paymentStatus} />
      {done && <Link className="btn btn-line btn-small" to={`/orders/${order._id}`} aria-label={`Track the order from ${order.sellerName}`}>Track</Link>}
      {order.canPay && !isCash && <button type="button" className="btn btn-main" disabled={Boolean(payingOrderId) || paymentInProgress} onClick={() => startPayment(order._id)}>{payingOrderId === order._id ? 'Connecting…' : 'Pay with eSewa'}</button>}
    </li>)}</ul>
    {paymentInProgress && <p className="muted">A payment is still being verified. Refresh after you return from eSewa.</p>}
    {!done && !nextPayment && !paymentInProgress && <p className="muted">Any unpaid order may have expired. Check your orders, and place a new one if you need to.</p>}
    <div className="actions"><Link className="btn btn-main" to="/orders">View my orders</Link>{done ? <Link className="btn btn-line" to="/shop">Keep shopping</Link> : <button type="button" className="btn btn-line" disabled={loading} onClick={load}><Icon name="refresh" size={18} />{loading ? 'Refreshing…' : 'Refresh payment status'}</button>}</div>
  </div>;
}
