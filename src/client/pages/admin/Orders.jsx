import { useState } from 'react';
import { Link } from 'react-router-dom';
import { send } from '../../lib/api.js';
import { formatDate, money, paymentMethodName, plural, sentence, shortId, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { usePaged } from '../../lib/usePaged.js';
import { DataTable, Workspace } from '../../components/Workspace.jsx';
import { ConfirmButton, EmptyState, Loading, Message, Pager, Status } from '../../components/ui.jsx';

const STAGES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function AdminOrders() {
  const { notify } = useShop();
  const { data, page, setPage, loading, error, reload } = usePaged('/api/v1/admin/orders?limit=25');
  const [busy, setBusy] = useState('');
  useDocumentTitle('Manage orders');
  const update = async (order, orderStatus) => {
    setBusy(order._id);
    try {
      const result = await send(`/api/v1/orders/${order._id}`, 'PATCH', { orderStatus });
      notify(result.message || `${shortId(order._id)} is updated.`);
      await reload();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy('');
    }
  };
  return <Workspace area="admin" title="Orders">
    <Message>{error}</Message>
    {!data ? !error && <Loading label="Loading orders" /> : data.orders?.length ? <>
      <DataTable label="Orders" busy={loading} columns={['Order', 'Customer', 'Total', 'Payment', 'Status', 'Actions']} rows={data.orders.map((order) => ({
        key: order._id,
        cells: [
          <span className="cell-stack"><Link to={`/orders/${order._id}`}>{shortId(order._id)}</Link><small>{formatDate(order.createdAt)}, {plural(order.items.length, 'item')}</small></span>,
          <span className="cell-stack">{order.shippingAddress?.fullName}<small>{order.shippingAddress?.city}</small></span>,
          money(order.total),
          <span className="cell-stack"><Status value={order.paymentStatus} /><small>{paymentMethodName(order.paymentMethod)}</small></span>,
          order.orderStatus === 'CANCELLED' ? <Status value="CANCELLED" /> : <select aria-label={`Status of order ${shortId(order._id)}`} value={order.orderStatus} disabled={busy === order._id} onChange={(event) => update(order, event.target.value)}>{STAGES.map((stage) => <option key={stage} value={stage}>{sentence(stage.toLowerCase())}</option>)}</select>,
          !['CANCELLED', 'DELIVERED'].includes(order.orderStatus) && order.paymentStatus !== 'PAID' && <ConfirmButton confirmLabel="Yes, cancel it" disabled={busy === order._id} onConfirm={() => update(order, 'CANCELLED')} aria-label={`Cancel order ${shortId(order._id)}`}>Cancel</ConfirmButton>
        ]
      }))} />
      <Pager page={page} pages={data.pages} onPage={setPage} label="Order pages" />
    </> : <EmptyState icon="receipt" title="No orders yet">They’ll show up here as customers check out.</EmptyState>}
  </Workspace>;
}
