import { useEffect, useState } from 'react';
import { request } from '../lib/api.js';
import { useDocumentTitle } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { AccountShell } from '../components/AccountShell.jsx';
import { GridSkeleton, ProductGrid } from '../components/ProductCard.jsx';
import { EmptyState, ShopLink } from '../components/ui.jsx';

export default function Wishlist() {
  const { saved } = useShop();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useDocumentTitle('Wishlist');
  useEffect(() => {
    setError('');
    request('/api/v1/users/wishlist').then((data) => setItems(data.wishlist || [])).catch((err) => setError(err.message));
  }, [attempt, saved]);
  return <AccountShell>
    <h1>Wishlist</h1>
    {error ? <EmptyState icon="alert" title="We couldn’t load your wishlist" action={<button type="button" className="btn btn-main" onClick={() => setAttempt((count) => count + 1)}>Try again</button>}>{error}</EmptyState>
      : !items ? <GridSkeleton count={3} />
        : items.length ? <ProductGrid products={items} />
          : <EmptyState icon="heart" title="Nothing saved yet" action={<ShopLink />}>Tap the heart on any product to keep it here.</EmptyState>}
  </AccountShell>;
}
