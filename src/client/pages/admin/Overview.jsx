import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../../lib/api.js';
import { formatDate, money, shortId, useDocumentTitle } from '../../lib/format.js';
import { usePaged } from '../../lib/usePaged.js';
import { Stats, Workspace } from '../../components/Workspace.jsx';
import { EmptyState, Loading, Message, Status } from '../../components/ui.jsx';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const orders = usePaged('/api/v1/admin/orders?limit=8');
  useDocumentTitle('Admin');
  useEffect(() => { request('/api/v1/admin/dashboard').then((data) => setStats(data.stats)).catch((err) => setError(err.message)); }, []);
  return <Workspace area="admin" title="Overview">
    <Message>{error || orders.error}</Message>
    {stats ? <Stats items={[['Completed sales', money(stats.revenue)], ['Orders', stats.totalOrders], ['Products', stats.totalProducts], ['People', stats.totalUsers], ['Buyers', stats.buyers], ['Sellers', stats.sellers]]} /> : !error && <Loading rows={1} label="Loading totals" />}
    <section><div className="section-head"><h2>Recent orders</h2><Link className="text-link" to="/admin/orders">Manage orders</Link></div>
      {!orders.data ? !orders.error && <Loading label="Loading orders" /> : orders.data.orders?.length ? <ul className="plain-list">{orders.data.orders.map((order) => <li key={order._id}><Link to={`/orders/${order._id}`}><span className="row-copy"><strong>{shortId(order._id)}</strong><small>{formatDate(order.createdAt)}, to {order.shippingAddress?.city || 'Nepal'}</small></span><Status value={order.orderStatus} /><Status value={order.paymentStatus} prefix="Payment" /><strong>{money(order.total)}</strong></Link></li>)}</ul> : <EmptyState icon="receipt" title="No orders yet">They’ll show up here as customers check out.</EmptyState>}
    </section>
  </Workspace>;
}
