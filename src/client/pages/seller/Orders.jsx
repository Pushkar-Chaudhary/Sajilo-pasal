import { useState } from 'react';
import { send } from '../../lib/api.js';
import { formatDateTime, money, paymentMethodName, shortId, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { usePaged } from '../../lib/usePaged.js';
import { Workspace } from '../../components/Workspace.jsx';
import { EmptyState, Loading, Message, Pager, ProductImage, Status } from '../../components/ui.jsx';

const STAGES = [['PENDING', 'Not started'], ['PROCESSING', 'Preparing'], ['SHIPPED', 'Shipped'], ['DELIVERED', 'Delivered']];

function SellerOrder({ order, onChanged }) {
  const { notify } = useShop();
  const [busy, setBusy] = useState('');
  const address = order.shippingAddress || {};
  const phone = address.phone || order.buyer?.phone;
  const cancelled = order.stockReleased || order.orderStatus === 'CANCELLED';
  const unpaid = order.paymentMethod === 'esewa' && order.paymentStatus !== 'PAID';

  const update = async (item, fulfillmentStatus) => {
    setBusy(item._id);
    try {
      await send(`/api/v1/orders/${order._id}/items/${item._id}/status`, 'PATCH', { fulfillmentStatus });
      await onChanged();
      notify(`${item.productName} is marked ${STAGES.find(([value]) => value === fulfillmentStatus)[1].toLowerCase()}.`);
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  return <li className="seller-order">
    <header><h2>{shortId(order._id)}</h2><span className="muted">{formatDateTime(order.createdAt)}</span><Status value={order.orderStatus} /><Status value={order.paymentStatus} prefix={`${paymentMethodName(order.paymentMethod)}:`} /></header>
    <div className="seller-order-body">
      <ul className="line-items">{order.items.map((item) => <li key={item._id}>
        <span className="thumb"><ProductImage src={item.product?.images?.[0]} sizes="56px" /></span>
        <span className="row-copy"><strong>{item.productName}</strong><small>{item.quantity} × {money(item.price)} = {money(item.subtotal)}</small></span>
        <label className="field"><span className="sr-only">Fulfillment status for {item.productName}</span>
          <select value={item.fulfillmentStatus || 'PENDING'} disabled={cancelled || unpaid || busy === item._id} onChange={(event) => update(item, event.target.value)}>
            {STAGES.map(([value, label]) => <option key={value} value={value} disabled={value === 'PENDING'}>{label}</option>)}
            {item.fulfillmentStatus === 'CANCELLED' && <option value="CANCELLED">Cancelled</option>}
          </select>
        </label>
      </li>)}</ul>
      <address>
        <strong>{address.fullName || order.buyer?.name || 'Customer'}</strong>
        {phone && <a href={`tel:${phone}`}>{phone}</a>}
        {order.buyer?.email && <a href={`mailto:${order.buyer.email}`}>{order.buyer.email}</a>}
        <span>{[address.addressLine1, address.addressLine2, address.city, address.state, address.country || 'Nepal'].filter(Boolean).join(', ')}</span>
      </address>
    </div>
    <footer>{unpaid && !cancelled && <span className="muted">Wait for the eSewa payment before you send this order.</span>}<span>Your subtotal <strong>{money(order.sellerSubtotal ?? order.items.reduce((sum, item) => sum + item.subtotal, 0))}</strong></span></footer>
  </li>;
}

export default function SellerOrders() {
  useDocumentTitle('Seller orders');
  const { data, page, setPage, loading, error, reload } = usePaged('/api/v1/orders/seller');
  return <Workspace area="seller" title="Orders containing your products">
    <Message>{error}</Message>
    {!data ? !error && <Loading label="Loading orders" /> : data.orders?.length ? <>
      <ul className="seller-orders" aria-busy={loading}>{data.orders.map((order) => <SellerOrder key={order._id} order={order} onChanged={reload} />)}</ul>
      <Pager page={page} pages={data.pages} onPage={setPage} label="Seller order pages" />
    </> : <EmptyState icon="receipt" title="No orders yet">New orders will appear here, with the customer’s delivery details.</EmptyState>}
  </Workspace>;
}
