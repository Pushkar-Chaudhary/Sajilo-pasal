import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { request } from '../lib/api.js';
import { money, shortId, useDocumentTitle } from '../lib/format.js';
import { Icon } from '../components/Icon.jsx';
import { Message, Status } from '../components/ui.jsx';

export default function PaymentResult() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const created = params.get('status') === 'created';
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  useDocumentTitle('Payment status');
  useEffect(() => {
    if (orderId) request(`/api/v1/orders/${orderId}`).then((data) => setOrder(data.order)).catch((err) => setError(err.message));
  }, [orderId]);
  const paid = order?.paymentStatus === 'PAID';
  return <div className="wrap page narrow result">
    {(paid || created) && <span className="result-mark" aria-hidden="true"><Icon name="check" size={46} /></span>}
    <h1>{paid ? 'Paid and confirmed' : created ? 'Order placed' : 'We’re checking your payment'}</h1>
    <p className="lead">{paid ? 'Your eSewa payment is verified and your order is confirmed.' : created ? 'Your order is saved. You can follow its status in your orders.' : 'The payment isn’t confirmed yet. Check again shortly.'}</p>
    <Message>{error}</Message>
    {order && <ul className="pay-list"><li><div className="row-copy"><strong>Order {shortId(order._id)}</strong><small>{money(order.total)}</small></div><Status value={order.paymentStatus} prefix="Payment" /><Status value={order.orderStatus} /></li></ul>}
    <div className="actions"><Link className="btn btn-main" to={order ? `/orders/${order._id}` : '/orders'}>{order ? 'Track this order' : 'View my orders'}</Link><Link className="btn btn-line" to="/shop">Keep shopping</Link></div>
  </div>;
}
