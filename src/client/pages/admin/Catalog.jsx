import { send } from '../../lib/api.js';
import { money, sentence, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { usePaged } from '../../lib/usePaged.js';
import { DataTable, Workspace } from '../../components/Workspace.jsx';
import { EmptyState, Loading, Message, Pager, ProductImage, Status } from '../../components/ui.jsx';

export default function AdminCatalog() {
  const { notify } = useShop();
  const { data, page, setPage, loading, error, reload } = usePaged('/api/v1/admin/products');
  useDocumentTitle('Products');
  const setVisible = async (product, isActive) => {
    try {
      await send(`/api/v1/admin/products/${product._id}`, 'PATCH', { isActive });
      notify(`${product.name} is ${isActive ? 'back in' : 'hidden from'} the shop.`);
      await reload();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    }
  };
  return <Workspace area="admin" title="Products">
    <Message>{error}</Message>
    {!data ? !error && <Loading label="Loading products" /> : data.products?.length ? <>
      <DataTable label="Products" busy={loading} columns={['Product', 'Seller', 'Category', 'Price', 'Stock', 'Status', 'Actions']} rows={data.products.map((product) => ({
        key: product._id,
        cells: [
          <span className="cell-product"><span className="thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="56px" /></span><strong>{product.name}</strong></span>,
          product.seller?.name || 'Unknown',
          sentence(product.category),
          money(product.price),
          product.stock,
          <Status value={product.isActive ? 'Active' : 'Hidden'} />,
          <button type="button" className="btn btn-line btn-small" onClick={() => setVisible(product, !product.isActive)} aria-label={`${product.isActive ? 'Hide' : 'Restore'} ${product.name}`}>{product.isActive ? 'Hide' : 'Restore'}</button>
        ]
      }))} />
      <Pager page={page} pages={data.pages} onPage={setPage} label="Product pages" />
    </> : <EmptyState icon="box" title="No products yet">Listings appear here as sellers publish them.</EmptyState>}
  </Workspace>;
}
