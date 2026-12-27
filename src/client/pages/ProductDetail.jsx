import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { request } from '../lib/api.js';
import { DELIVERY_FEE, FREE_DELIVERY_FROM, fullOriginOf, money, sentence, useDocumentTitle } from '../lib/format.js';
import { useTilt } from '../lib/motion.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from '../components/Icon.jsx';
import { AddButton, ProductGrid, SaveButton } from '../components/ProductCard.jsx';
import { EmptyState, ProductImage, QuantityStepper, ShopLink } from '../components/ui.jsx';

function Gallery({ product }) {
  const images = product.images?.length ? product.images : [undefined];
  const [index, setIndex] = useState(0);
  const tilt = useTilt();
  const shown = Math.min(index, images.length - 1);
  return <div className="gallery" data-product={product._id}>
    <div className="gallery-stage" {...tilt}>
      <div className="gallery-photo" style={{ viewTransitionName: 'product-photo' }}>
        <ProductImage src={images[shown]} alt={product.name} category={product.category} eager sizes="(max-width: 900px) 96vw, 620px" />
      </div>
    </div>
    {images.length > 1 && <div className="gallery-thumbs" role="group" aria-label="Product photos">
      {images.map((image, position) => <button key={image} type="button" aria-label={`Photo ${position + 1} of ${images.length}`} aria-pressed={position === shown} onClick={() => setIndex(position)}><ProductImage src={image} category={product.category} sizes="80px" /></button>)}
    </div>}
  </div>;
}

export default function ProductDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { buyNow } = useShop();
  const preview = location.state?.preview?._id === id ? location.state.preview : null;
  const [loaded, setLoaded] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const fresh = loaded?._id === id ? loaded : null;
  const product = fresh || preview;
  useDocumentTitle(product?.name || 'Product');

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setQuantity(1);
    request(`/api/v1/products/${id}`, { signal: controller.signal })
      .then((data) => setLoaded(data.product))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => controller.abort();
  }, [id]);

  const category = product?.category;
  useEffect(() => {
    if (!category) return undefined;
    const controller = new AbortController();
    request(`/api/v1/products?${new URLSearchParams({ category, limit: '5' })}`, { signal: controller.signal })
      .then((data) => setRelated((data.products || []).filter((item) => item._id !== id).slice(0, 4)))
      .catch(() => {});
    return () => controller.abort();
  }, [category, id]);

  if (error) return <div className="wrap page"><EmptyState page icon="alert" title="This product isn’t available" action={<ShopLink>Back to the shop</ShopLink>}>{error}</EmptyState></div>;
  if (!product) return <div className="wrap page"><div className="detail" role="status"><span className="sr-only">Loading product…</span><span className="bone bone-photo" /><div><span className="bone bone-line" /><span className="bone bone-line short" /><span className="bone bone-block" /></div></div></div>;

  const max = Math.min(product.stock || 1, 99);
  const available = product.stock > 0;
  // A preview from the listing paints instantly; buying waits for the live stock.
  const sellable = fresh || { ...product, stock: 0 };
  const buttons = <>
    <AddButton product={sellable} quantity={quantity} className="btn btn-line btn-large" />
    <button type="button" className="btn btn-main btn-large" disabled={sellable.stock <= 0} onClick={() => buyNow(product, quantity)}>Buy now</button>
  </>;
  return <div className="wrap page">
    <nav className="crumbs" aria-label="Breadcrumb"><Link to="/shop">Shop</Link><Icon name="right" size={14} /><Link to={`/shop?category=${encodeURIComponent(product.category || '')}`}>{sentence(product.category)}</Link></nav>
    <div className="detail" data-product={product._id}>
      <Gallery key={product._id} product={product} />
      <section className="detail-copy">
        <p className="origin"><Icon name="pin" size={17} />{fullOriginOf(product.location)}</p>
        <h1>{product.name}</h1>
        <p className="price">{money(product.price)}</p>
        <p className={`stock${available ? '' : ' is-out'}`}>{available ? (product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`) : 'Sold out for now'}</p>
        {product.description && <p className="detail-text">{product.description}</p>}
        <div className="buy">
          <div className="buy-row">
            <QuantityStepper value={Math.min(quantity, max)} max={max} onCommit={setQuantity} label="Quantity" disabled={!available} />
            {quantity > 1 && <p>{money(product.price * quantity)} for {quantity}</p>}
            <SaveButton product={product} label />
          </div>
          <div className="buy-buttons">{buttons}</div>
        </div>
        <dl className="detail-facts">
          <div><dt><Icon name="store" />Sold by</dt><dd>{product.seller?.name || 'Independent seller'}</dd></div>
          <div><dt><Icon name="truck" />Delivery</dt><dd>{money(DELIVERY_FEE)}, or free from {money(FREE_DELIVERY_FROM)} with this seller</dd></div>
          <div><dt><Icon name="cash" />Payment</dt><dd>Cash on delivery, or eSewa where the seller accepts it</dd></div>
        </dl>
      </section>
    </div>
    <div className="buybar" data-product={product._id}><span><strong>{money(product.price * quantity)}</strong><small>{product.name}</small></span>{buttons}</div>
    {related.length > 0 && <section className="section" aria-labelledby="related-title">
      <div className="section-head"><h2 id="related-title">More {sentence(product.category).toLowerCase()}</h2></div>
      <ProductGrid products={related} />
    </section>}
  </div>;
}
