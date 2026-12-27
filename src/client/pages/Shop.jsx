import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { request } from '../lib/api.js';
import { money, plural, sentence, useDocumentTitle, westToEast } from '../lib/format.js';
import { useMediaQuery } from '../lib/motion.js';
import { useShop } from '../lib/shop.jsx';
import { Icon, categoryIcon } from '../components/Icon.jsx';
import { GridSkeleton, ProductGrid } from '../components/ProductCard.jsx';
import { Dialog, EmptyState, Field, Message, Pager, SelectField } from '../components/ui.jsx';

const SORTS = [
  { value: 'newest', label: 'Recently added' },
  { value: 'priceLow', label: 'Price: low to high' },
  { value: 'priceHigh', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' }
];
const TYPED = ['minPrice', 'maxPrice', 'district', 'municipality'];
const LABELS = {
  search: (value) => `“${value}”`,
  category: sentence,
  province: (value) => value,
  district: (value) => `${value} district`,
  municipality: (value) => value,
  minPrice: (value) => `From ${money(value)}`,
  maxPrice: (value) => `Up to ${money(value)}`,
  inStock: () => 'In stock'
};

function Filters({ params, onChange, onDone }) {
  const { provinces } = useShop();
  const read = () => Object.fromEntries(TYPED.map((key) => [key, params.get(key) || '']));
  const [draft, setDraft] = useState(read);
  const [error, setError] = useState('');
  useEffect(() => { setDraft(read()); setError(''); }, [params]);
  const type = (key) => ({ value: draft[key], onChange: (event) => setDraft((current) => ({ ...current, [key]: event.target.value })) });
  const apply = (event) => {
    event.preventDefault();
    if (draft.minPrice && draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice)) {
      setError('The lowest price is above the highest price.');
      return;
    }
    onChange(Object.fromEntries(TYPED.map((key) => [key, draft[key].trim()])));
    onDone?.();
  };
  return <form className="filters" onSubmit={apply}>
    <label className="switch"><input type="checkbox" checked={params.get('inStock') === 'true'} onChange={(event) => onChange({ inStock: event.target.checked ? 'true' : '' })} /><span>In stock only</span></label>
    <SelectField label="Province" value={params.get('province') || ''} onChange={(event) => onChange({ province: event.target.value })} options={[{ value: '', label: 'All of Nepal' }, ...westToEast(provinces)]} />
    <Field label="District" maxLength="80" {...type('district')} />
    <Field label="Municipality" maxLength="100" {...type('municipality')} />
    <fieldset className="filter-price"><legend>Price in rupees</legend>
      <input type="number" inputMode="numeric" min="0" placeholder="From" aria-label="Lowest price" {...type('minPrice')} />
      <input type="number" inputMode="numeric" min="0" placeholder="To" aria-label="Highest price" {...type('maxPrice')} />
    </fieldset>
    <Message>{error}</Message>
    <button className="btn btn-main">Apply filters</button>
  </form>;
}

export default function Shop() {
  const { categories } = useShop();
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const wide = useMediaQuery('(min-width: 1000px)');
  const query = params.toString();

  const category = params.get('category') || '';
  const search = params.get('search') || '';
  const province = params.get('province') || '';
  const title = search ? `Results for “${search}”` : category ? sentence(category) : province ? `From ${province}` : 'Everything in the shop';
  useDocumentTitle(title);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    request(`/api/v1/products?${query}`, { signal: controller.signal })
      .then((data) => { setResult({ products: data.products || [], pages: data.pages || 1, total: data.total || 0, query }); setError(''); setLoading(false); })
      .catch((err) => { if (err.name !== 'AbortError') { setError(err.message); setLoading(false); } });
    return () => controller.abort();
  }, [query, attempt]);

  // Read the live URL, not the last render, so quick successive changes all count.
  const change = (values) => {
    const next = new URLSearchParams(window.location.search);
    Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); });
    next.delete('page');
    setParams(next, { preventScrollReset: true });
  };
  const goToPage = (page) => {
    const next = new URLSearchParams(params);
    next.set('page', String(page));
    setParams(next);
  };
  const clear = () => setParams(params.get('sort') ? { sort: params.get('sort') } : {}, { preventScrollReset: true });
  const active = Object.keys(LABELS).filter((key) => params.get(key));
  const extra = active.filter((key) => key !== 'category' && key !== 'search').length;

  return <div className="wrap page">
    <div className="shop-head">
      <h1>{title}</h1>
      <p role="status">{result && !error ? plural(result.total, 'product') : ' '}</p>
    </div>
    {categories.length > 0 && <nav className="chips chips-scroll" aria-label="Categories">
      <button type="button" className="chip" aria-pressed={!category} onClick={() => change({ category: '' })}>Everything</button>
      {categories.map((name) => <button key={name} type="button" className="chip" aria-pressed={category.toLowerCase() === name} onClick={() => change({ category: name })}><Icon name={categoryIcon(name)} size={18} />{sentence(name)}</button>)}
    </nav>}
    <div className="shop-layout">
      {wide && <aside aria-label="Filters"><h2>Filters</h2><Filters params={params} onChange={change} /></aside>}
      <div>
        <div className="shop-bar">
          {!wide && <button type="button" className="btn btn-line" onClick={() => setSheetOpen(true)}><Icon name="filter" size={19} />Filters{extra > 0 && ` (${extra})`}</button>}
          <div className="active-filters">
            {active.map((key) => <button key={key} type="button" className="chip chip-on" onClick={() => change({ [key]: '' })} aria-label={`Remove filter ${LABELS[key](params.get(key))}`}>{LABELS[key](params.get(key))}<Icon name="close" size={15} /></button>)}
            {active.length > 1 && <button type="button" className="text-link" onClick={clear}>Clear all</button>}
          </div>
          <label className="sort"><span>Sort by</span><select value={params.get('sort') || 'newest'} onChange={(event) => change({ sort: event.target.value })}>{SORTS.map((sort) => <option key={sort.value} value={sort.value}>{sort.label}</option>)}</select></label>
        </div>
        {error ? <EmptyState icon="alert" title="We couldn’t load the products" action={<button type="button" className="btn btn-main" onClick={() => setAttempt((count) => count + 1)}>Try again</button>}>{error}</EmptyState>
          : !result ? <GridSkeleton />
            : <div className={`results${loading ? ' is-stale' : ''}`} key={result.query} aria-busy={loading}>
              {result.products.length ? <ProductGrid products={result.products} eagerCount={4} />
                : <EmptyState icon="search" title="Nothing matches yet" action={active.length > 0 && <button type="button" className="btn btn-main" onClick={clear}>Clear filters</button>}>{active.length > 0 ? 'Try removing a filter or searching for something broader.' : 'New listings will show up here.'}</EmptyState>}
              <Pager page={Number(params.get('page')) || 1} pages={result.pages} onPage={goToPage} label="Product pages" />
            </div>}
      </div>
    </div>
    {!wide && <Dialog open={sheetOpen} onClose={() => setSheetOpen(false)} label="Filters" className="dialog-sheet">
      <div className="sheet-head"><h2>Filters</h2><button type="button" className="tool" onClick={() => setSheetOpen(false)} aria-label="Close filters"><Icon name="close" /></button></div>
      <Filters params={params} onChange={change} onDone={() => setSheetOpen(false)} />
    </Dialog>}
  </div>;
}
