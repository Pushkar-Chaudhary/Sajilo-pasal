import { Link } from 'react-router-dom';
import { formatDate, money, plural, shortId, useDocumentTitle } from '../../lib/format.js';
import { usePaged } from '../../lib/usePaged.js';
import { Stats, Workspace } from '../../components/Workspace.jsx';
import { EmptyState, Loading, Message, ProductImage, Status } from '../../components/ui.jsx';

export default function SellerOverview() {
  useDocumentTitle('Seller studio');
  const products = usePaged('/api/v1/products/seller/my-products?limit=200');
  const orders = usePaged('/api/v1/orders/seller?limit=50');
  const ready = products.data && orders.data;
  const open = (orders.data?.orders || []).filter((order) => !['DELIVERED', 'CANCELLED'].includes(order.orderStatus) && (order.paymentMethod !== 'esewa' || order.paymentStatus === 'PAID'));
  const low = (products.data?.products || []).filter((product) => product.isActive && product.stock <= 5).sort((a, b) => a.stock - b.stock);
  return <Workspace area="seller" title="Overview" action={<Link to="/seller/products?new=1" className="btn btn-main">List a product</Link>}>
    <Message>{products.error || orders.error}</Message>
    {!ready ? !(products.error || orders.error) && <Loading label="Loading your studio" /> : <>
      <Stats items={[['Orders to send', open.length], ['Active products', products.data.activeCount || 0], ['All orders', orders.data.total || 0], ['Paid sales', money(orders.data.salesTotal)]]} />
      <div className="work-columns">
        <section><div className="section-head"><h2>Orders to send</h2><Link className="text-link" to="/seller/orders">All orders</Link></div>
          {open.length ? <ul className="plain-list">{open.slice(0, 6).map((order) => <li key={order._id}><Link to="/seller/orders"><span className="row-copy"><strong>{order.shippingAddress?.fullName || order.buyer?.name || 'Customer'}</strong><small>{shortId(order._id)}, {formatDate(order.createdAt)}, {plural(order.items.length, 'item')}</small></span><Status value={order.orderStatus} /><strong>{money(order.sellerSubtotal)}</strong></Link></li>)}</ul>
            : <EmptyState icon="receipt" title="You’re all caught up">New orders will appear here.</EmptyState>}
        </section>
        <section><div className="section-head"><h2>Running low</h2><Link className="text-link" to="/seller/products">All products</Link></div>
          {low.length ? <ul className="plain-list">{low.slice(0, 6).map((product) => <li key={product._id}><Link to="/seller/products" state={{ edit: product }}><span className="thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="56px" /></span><span className="row-copy"><strong>{product.name}</strong><small>{product.stock ? `${product.stock} left` : 'Sold out'}</small></span><span className="text-link">Restock</span></Link></li>)}</ul>
            : <EmptyState icon="box" title={products.data.total ? 'Stock looks healthy' : 'No products yet'} action={!products.data.total && <Link to="/seller/products?new=1" className="btn btn-main">List a product</Link>}>{products.data.total ? 'Anything with five or fewer left shows up here.' : 'Your first listing starts here.'}</EmptyState>}
        </section>
      </div>
    </>}
  </Workspace>;
}
