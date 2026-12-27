import { Link } from 'react-router-dom';
import { formatDate, money, plural, shortId } from '../lib/format.js';
import { Icon } from './Icon.jsx';
import { MiniTrack } from './OrderTracker.jsx';
import { ProductImage, Status } from './ui.jsx';

export function OrderRow({ order, index = 0 }) {
  const names = order.items.map((item) => item.productName).join(', ');
  return <li className="order-item" style={{ '--i': Math.min(index, 8) }}><Link to={`/orders/${order._id}`} className="order-row">
    <span className="order-thumbs" aria-hidden="true">{order.items.slice(0, 3).map((item) => <span key={item._id} className="thumb"><ProductImage src={item.product?.images?.[0]} sizes="56px" /></span>)}</span>
    <span className="row-copy"><strong>{names}</strong><small>{shortId(order._id)}, {formatDate(order.createdAt)}, {plural(order.items.length, 'item')}</small><MiniTrack status={order.orderStatus} /></span>
    <span className="order-state"><Status value={order.orderStatus} /><Status value={order.paymentStatus} prefix="Payment" /></span>
    <strong className="order-sum">{money(order.total)}</strong>
    <Icon name="right" size={20} />
  </Link></li>;
}
