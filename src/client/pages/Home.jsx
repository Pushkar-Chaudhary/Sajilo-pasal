import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { loadCatalogSnapshot } from '../lib/api.js';
import { DELIVERY_FEE, FREE_DELIVERY_FROM, money, plural, sentence, useDocumentTitle, westToEast } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { HeroStage } from '../components/HeroStage.jsx';
import { Icon, categoryIcon } from '../components/Icon.jsx';
import { MealPlanner } from '../components/MealPlanner.jsx';
import { GridSkeleton, ProductGrid } from '../components/ProductCard.jsx';
import { Ridges } from '../components/Ridges.jsx';
import { EmptyState, ProductImage } from '../components/ui.jsx';

function Provinces({ products }) {
  const { provinces } = useShop();
  const [open, setOpen] = useState(null);
  const groups = useMemo(() => westToEast(provinces).map((name) => {
    const found = products.filter((product) => product.location?.province === name);
    return { name, found, cover: found.find((product) => product.images?.[0]) };
  }), [provinces, products]);
  if (!groups.length) return null;
  const active = open ?? Math.max(0, groups.findIndex((group) => group.name === 'Gandaki'));
  return <section className="wrap section" aria-labelledby="provinces-title">
    <div className="section-head">
      <h2 id="provinces-title">Follow it back to where it grew</h2>
      <p>Every listing names its district. Pick a province, from Sudurpashchim in the west to Koshi in the east.</p>
    </div>
    <div className="provinces">
      {groups.map((group, index) => <Link
        key={group.name}
        to={`/shop?province=${encodeURIComponent(group.name)}`}
        className={`province${index === active ? ' is-open' : ''}`}
        onMouseEnter={() => setOpen(index)}
        onFocus={() => setOpen(index)}
      >
        <ProductImage src={group.cover?.images?.[0]} category={group.cover?.category} sizes="(max-width: 800px) 90vw, 560px" />
        <span className="province-copy">
          <strong>{group.name}</strong>
          <span>{group.found.length ? group.found.slice(0, 2).map((product) => product.name).join(', ') : 'No listings yet'}</span>
        </span>
      </Link>)}
    </div>
  </section>;
}

export default function Home() {
  const [params] = useSearchParams();
  const { categories, user } = useShop();
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useDocumentTitle();

  useEffect(() => {
    let active = true;
    setError('');
    loadCatalogSnapshot()
      .then((data) => { if (active) setCatalog(data); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [attempt]);

  const products = catalog?.products || [];
  const tiles = useMemo(() => {
    const complete = (catalog?.pages || 1) <= 1;
    return categories.map((name) => {
      const found = products.filter((product) => product.category === name);
      return { name, cover: found.find((product) => product.images?.[0])?.images[0], count: complete ? found.length : null };
    }).sort((a, b) => Number(Boolean(b.cover)) - Number(Boolean(a.cover)) || (b.count || 0) - (a.count || 0));
  }, [categories, catalog]);

  // Catalog links used to live on the home page, so old bookmarks still resolve.
  if (params.size) return <Navigate to={`/shop?${params}`} replace />;

  const inStock = products.filter((product) => product.stock > 0 && product.images?.[0]);
  return <>
    <section className="hero">
      <Ridges />
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>Good things from across Nepal, in one bag</h1>
          <p>Fresh produce, pantry staples and everyday essentials, bought straight from local sellers.</p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-gold btn-large" viewTransition>Shop everything<Icon name="arrow" size={20} /></Link>
            <a href="#meal-planner" className="btn btn-ghost btn-large">Get meal ideas</a>
          </div>
        </div>
        {inStock.length > 0 ? <HeroStage products={inStock.slice(0, 8)} /> : <div className="stage stage-empty" aria-hidden="true" />}
      </div>
    </section>

    <section className="wrap facts" aria-label="Delivery and payment">
      <p><Icon name="truck" size={26} /><span><strong>{money(DELIVERY_FEE)} delivery per seller</strong>Free from {money(FREE_DELIVERY_FROM)} with one seller</span></p>
      <p><Icon name="cash" size={26} /><span><strong>Cash on delivery</strong>Pay when your order reaches you</span></p>
      <p><Icon name="wallet" size={26} /><span><strong>eSewa, paid to the seller</strong>Where every seller in your bag accepts it</span></p>
    </section>

    {tiles.length > 0 && <section className="wrap section" aria-labelledby="categories-title">
      <div className="section-head"><h2 id="categories-title">Start with a category</h2></div>
      {[tiles.filter((tile) => tile.cover), tiles.filter((tile) => !tile.cover)].map((row, index) => row.length > 0 && <div className="tiles" key={index}>
        {row.map((tile) => <Link key={tile.name} to={`/shop?category=${encodeURIComponent(tile.name)}`} className={`tile${tile.cover ? ' has-photo' : ''}`} viewTransition>
          {tile.cover ? <ProductImage src={tile.cover} category={tile.name} sizes="(max-width: 700px) 92vw, 420px" /> : <Icon name={categoryIcon(tile.name)} size={34} />}
          <span className="tile-copy"><strong>{sentence(tile.name)}</strong>{tile.count !== null && catalog && <span>{tile.count ? plural(tile.count, 'product') : 'No products yet'}</span>}</span>
        </Link>)}
      </div>)}
    </section>}

    <section className="wrap section" aria-labelledby="new-title">
      <div className="section-head"><h2 id="new-title">New in the shop</h2><Link to="/shop" className="text-link" viewTransition>See everything<Icon name="arrow" size={18} /></Link></div>
      {error ? <EmptyState icon="alert" title="We couldn’t load the products" action={<button type="button" className="btn btn-main" onClick={() => setAttempt((count) => count + 1)}>Try again</button>}>{error}</EmptyState>
        : !catalog ? <GridSkeleton />
          : products.length ? <ProductGrid products={products.slice(0, 8)} />
            : <EmptyState title="The shelves are being stocked">Check back soon for the first listings.</EmptyState>}
    </section>

    <MealPlanner />

    {products.length > 0 && <Provinces products={products} />}

    {user?.role !== 'admin' && <section className="wrap section">
      <div className="sell">
        <div>
          <h2>Grow it, make it, sell it here</h2>
          <p>List your products, take orders from anywhere in Nepal and get eSewa payments straight to your own merchant account.</p>
        </div>
        <Link className="btn btn-main btn-large" to={user?.role === 'seller' ? '/seller' : user ? '/profile' : '/register?role=seller'}>{user?.role === 'seller' ? 'Open seller studio' : 'Start selling'}</Link>
      </div>
    </section>}
  </>;
}
