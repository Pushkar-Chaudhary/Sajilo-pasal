import { useEffect, useState } from 'react';
import { request } from '../lib/api.js';
import { useDocumentTitle } from '../lib/format.js';
import { isFinal, useRefresh } from '../lib/tracking.js';
import { AccountShell } from '../components/AccountShell.jsx';
import { OrderRow } from '../components/OrderRow.jsx';
import { EmptyState, Loading, Pager, ShopLink } from '../components/ui.jsx';

export default function Orders() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  useDocumentTitle('My orders');
  useEffect(() => {
    let active = true;
    setError('');
    request(`/api/v1/orders/my-orders?page=${page}`)
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [page, attempt]);
  useRefresh(() => {
    request(`/api/v1/orders/my-orders?page=${page}`).then((result) => { if (result.page === page) setData(result); }).catch(() => {});
  }, Boolean(data?.orders?.some((order) => !isFinal(order.orderStatus))), 30_000);
  return <AccountShell>
    <div><h1>My orders</h1><p className="muted">Open an order to track it.</p></div>
    {error ? <EmptyState icon="alert" title="We couldn’t load your orders" action={<button type="button" className="btn btn-main" onClick={() => setAttempt((count) => count + 1)}>Try again</button>}>{error}</EmptyState>
      : !data ? <Loading label="Loading your orders" />
        : data.orders?.length ? <><ul className="order-list">{data.orders.map((order, index) => <OrderRow key={order._id} order={order} index={index} />)}</ul><Pager page={page} pages={data.pages} onPage={setPage} label="Order pages" /></>
          : <EmptyState icon="receipt" title="No orders yet" action={<ShopLink />}>When you buy something, you can follow it here.</EmptyState>}
  </AccountShell>;
}
