import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { request, send } from '../../lib/api.js';
import { formValues, money, sentence, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { usePaged } from '../../lib/usePaged.js';
import { Icon } from '../../components/Icon.jsx';
import { DataTable, Workspace } from '../../components/Workspace.jsx';
import { ConfirmButton, EmptyState, Field, Loading, Message, Pager, ProductImage, SelectField, Status } from '../../components/ui.jsx';

const MAX_IMAGES = 8;
const MAX_BYTES = 4 * 1024 * 1024;

function ProductForm({ product, onDone }) {
  const { categories, provinces, notify } = useShop();
  const [images, setImages] = useState(product?.images || []);
  const [link, setLink] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const options = product?.category && !categories.includes(product.category) ? [...categories, product.category] : categories;

  const addImage = (url) => setImages((current) => (current.includes(url) ? current : [...current, url].slice(0, MAX_IMAGES)));
  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    if (!/^https:\/\//i.test(url)) { setError('Image links need to start with https://'); return; }
    addImage(url);
    setLink('');
    setError('');
  };
  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) { setError('That photo is larger than 4 MB. Choose a smaller one.'); return; }
    const body = new FormData();
    body.append('image', file);
    setUploading(true);
    setError('');
    try {
      const { image } = await request('/api/v1/products/images', { method: 'POST', body });
      addImage(image.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };
  const save = async (event) => {
    event.preventDefault();
    const { province, district, municipality, ward, ...raw } = formValues(event.currentTarget);
    const pending = link.trim();
    if (pending && !/^https:\/\//i.test(pending)) { setError('Image links need to start with https://'); return; }
    setSaving(true);
    setError('');
    try {
      await send(product ? `/api/v1/products/${product._id}` : '/api/v1/products', product ? 'PUT' : 'POST', {
        ...raw,
        price: Number(raw.price),
        stock: Number(raw.stock),
        location: { province, district, municipality, ward },
        images: [...new Set(pending ? [...images, pending] : images)].slice(0, MAX_IMAGES)
      });
      notify(product ? `${raw.name} is updated.` : `${raw.name} is live in the shop.`);
      onDone(true);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return <form onSubmit={save} className="product-form">
    <section><h2>What is it?</h2><div className="form-grid">
      <Field wide label="Product name" name="name" defaultValue={product?.name || ''} required maxLength="200" hint="Include the size or weight, such as 5 kg." />
      <label className="field wide"><span>Description</span><textarea name="description" rows="4" defaultValue={product?.description || ''} required /></label>
      <SelectField label="Category" name="category" defaultValue={product?.category || ''} placeholder="Choose a category" options={options} required key={options.length} />
    </div></section>
    <section><h2>Price and stock</h2><div className="form-grid">
      <Field label="Price (NPR)" name="price" type="number" inputMode="numeric" min="0" step="1" defaultValue={product?.price ?? ''} required />
      <Field label="Stock" name="stock" type="number" inputMode="numeric" min="0" step="1" defaultValue={product?.stock ?? ''} required />
    </div></section>
    <section><h2>Photos</h2><p className="muted">Up to {MAX_IMAGES}. The first one is the cover.</p>
      <div className="photo-list">
        {images.map((image, index) => <div key={image} className="photo-item"><ProductImage src={image} alt={`Photo ${index + 1}`} sizes="140px" />
          <div>{index > 0 && <button type="button" onClick={() => setImages([image, ...images.filter((item) => item !== image)])}>Make cover</button>}<button type="button" onClick={() => setImages(images.filter((item) => item !== image))} aria-label={`Remove photo ${index + 1}`}>Remove</button></div></div>)}
        {images.length < MAX_IMAGES && <label className="photo-add"><Icon name="image" size={28} /><span>{uploading ? 'Uploading…' : 'Upload a photo'}</span><small>JPEG, PNG, WebP or AVIF, up to 4 MB</small><input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={upload} /></label>}
      </div>
      {images.length < MAX_IMAGES && <div className="inline-form"><label className="field"><span>Or add an image link</span><input type="url" value={link} placeholder="https://" onChange={(event) => setLink(event.target.value)} /></label><button type="button" className="btn btn-line" onClick={addLink}>Add link</button></div>}
    </section>
    <section><h2>Where is it from?</h2><div className="form-grid">
      <SelectField label="Province" name="province" defaultValue={product?.location?.province || ''} placeholder="Choose a province" options={provinces} required key={provinces.length} />
      <Field label="District" name="district" defaultValue={product?.location?.district || ''} required maxLength="80" />
      <Field label="Municipality" name="municipality" defaultValue={product?.location?.municipality || ''} required maxLength="100" />
      <Field label="Ward (optional)" name="ward" defaultValue={product?.location?.ward || ''} maxLength="20" />
    </div></section>
    <Message>{error}</Message>
    <div className="actions"><button className="btn btn-main btn-large" disabled={uploading || saving}>{saving ? 'Saving…' : product ? 'Save changes' : 'Publish product'}</button><button type="button" className="btn btn-line btn-large" onClick={() => onDone(false)}>Cancel</button></div>
  </form>;
}

export default function SellerProducts() {
  const { notify } = useShop();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, page, setPage, loading, error, reload } = usePaged('/api/v1/products/seller/my-products');
  const editing = location.state?.edit || null;
  const adding = params.get('new') === '1';
  const formOpen = adding || Boolean(editing);
  useDocumentTitle(editing ? 'Edit product' : adding ? 'List a product' : 'Your products');
  useEffect(() => { if (formOpen) window.scrollTo(0, 0); }, [formOpen]);

  const close = (saved) => {
    navigate('/seller/products', { replace: true, state: null });
    if (saved) void reload();
  };
  const remove = async (product) => {
    try {
      await send(`/api/v1/products/${product._id}`, 'DELETE');
      notify(`${product.name} is no longer in the shop.`);
      await reload();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    }
  };

  if (formOpen) return <Workspace area="seller" title={editing ? 'Edit product' : 'List a product'}><ProductForm key={editing?._id || 'new'} product={editing} onDone={close} /></Workspace>;
  return <Workspace area="seller" title="Your products" action={<button type="button" className="btn btn-main" onClick={() => setParams({ new: '1' })}><Icon name="plus" size={18} />List a product</button>}>
    <Message>{error}</Message>
    {!data ? !error && <Loading label="Loading your products" /> : data.products?.length ? <>
      <DataTable label="Your products" busy={loading} columns={['Product', 'Category', 'Price', 'Stock', 'Status', 'Actions']} rows={data.products.map((product) => ({
        key: product._id,
        cells: [
          <span className="cell-product"><span className="thumb"><ProductImage src={product.images?.[0]} category={product.category} sizes="56px" /></span><strong>{product.name}</strong></span>,
          sentence(product.category),
          money(product.price),
          <span className={product.stock <= 5 ? 'bad' : undefined}>{product.stock}</span>,
          <Status value={product.isActive ? 'Active' : 'Hidden'} />,
          <span className="cell-actions"><button type="button" className="btn btn-line btn-small" onClick={() => navigate('/seller/products', { state: { edit: product } })} aria-label={`Edit ${product.name}`}>Edit</button>{product.isActive && <ConfirmButton confirmLabel="Yes, remove" onConfirm={() => remove(product)} aria-label={`Remove ${product.name}`}>Remove</ConfirmButton>}</span>
        ]
      }))} />
      <Pager page={page} pages={data.pages} onPage={setPage} label="Product pages" />
    </> : <EmptyState icon="box" title="No products yet" action={<button type="button" className="btn btn-main" onClick={() => setParams({ new: '1' })}>List a product</button>}>Your first listing starts here.</EmptyState>}
  </Workspace>;
}
