import { Link } from 'react-router-dom';
import { formatDate, money, plural, shortId } from '../lib/format.js';
import { Icon } from './Icon.jsx';
import { ProductImage, Status } from './ui.jsx';

export function OrderRow({ order }) {
  const names = order.items.map((item) => item.productName).join(', ');
  return <li><Link to={`/orders/${order._id}`} className="order-row">
    <span className="order-thumbs" aria-hidden="true">{order.items.slice(0, 3).map((item) => <span key={item._id} className="thumb"><ProductImage src={item.product?.images?.[0]} sizes="56px" /></span>)}</span>
    <span className="row-copy"><strong>{names}</strong><small>{shortId(order._id)}, {formatDate(order.createdAt)}, {plural(order.items.length, 'item')}</small></span>
    <span className="order-state"><Status value={order.orderStatus} /><Status value={order.paymentStatus} prefix="Payment" /></span>
    <strong className="order-sum">{money(order.total)}</strong>
    <Icon name="right" size={20} />
  </Link></li>;
}
