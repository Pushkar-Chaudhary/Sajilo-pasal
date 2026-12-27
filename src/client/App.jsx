import { Suspense, lazy, useEffect, useRef } from 'react';
import { Link, Navigate, Route, Routes, ScrollRestoration, useLocation, useRouteError } from 'react-router-dom';
import { useDocumentTitle } from './lib/format.js';
import { ShopProvider, useShop } from './lib/shop.jsx';
import { Footer } from './components/Footer.jsx';
import { Header, TabBar } from './components/Header.jsx';
import { HelpAssistant } from './components/HelpAssistant.jsx';
import { Toasts } from './components/Toasts.jsx';
import { EmptyState, Loading, PageLoading, ShopLink } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Shop from './pages/Shop.jsx';

const Auth = lazy(() => import('./pages/Auth.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const CheckoutPayments = lazy(() => import('./pages/CheckoutPayments.jsx'));
const PaymentResult = lazy(() => import('./pages/PaymentResult.jsx'));
const Orders = lazy(() => import('./pages/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/OrderDetail.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Wishlist = lazy(() => import('./pages/Wishlist.jsx'));
const SellerOverview = lazy(() => import('./pages/seller/Overview.jsx'));
const SellerProducts = lazy(() => import('./pages/seller/Products.jsx'));
const SellerOrders = lazy(() => import('./pages/seller/Orders.jsx'));
const SellerPayments = lazy(() => import('./pages/seller/Payments.jsx'));
const AdminOverview = lazy(() => import('./pages/admin/Overview.jsx'));
const AdminOrders = lazy(() => import('./pages/admin/Orders.jsx'));
const AdminCatalog = lazy(() => import('./pages/admin/Catalog.jsx'));
const AdminCategories = lazy(() => import('./pages/admin/Categories.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/Users.jsx'));

function Protected({ roles, children }) {
  const { user, loading, sessionError } = useShop();
  const location = useLocation();
  if (loading) return <div className="wrap page"><Loading label="Checking your account" /></div>;
  if (sessionError && !user) return <div className="wrap page"><EmptyState page icon="alert" title="We couldn’t check your account" action={<button type="button" className="btn btn-main" onClick={() => window.location.reload()}>Try again</button>}>{sessionError}</EmptyState></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  if (roles && !roles.includes(user.role)) {
    return <div className="wrap page"><EmptyState page icon="user" title="This area is for another kind of account" action={<ShopLink>Back to the shop</ShopLink>}>{roles.includes('seller') && user.role === 'buyer' ? <>Switch to seller mode from your <Link to="/profile">profile</Link> to open the seller studio.</> : 'Log in with an account that has access.'}</EmptyState></div>;
  }
  return children;
}
const guard = (page, roles) => <Protected roles={roles}>{page}</Protected>;

function NotFound() {
  useDocumentTitle('Page not found');
  return <div className="wrap page"><EmptyState page icon="search" title="We can’t find that page" action={<ShopLink />}>The link may be old, or the page may have moved.</EmptyState></div>;
}

export function CrashPage() {
  const error = useRouteError();
  useEffect(() => { console.error(error); }, [error]);
  return <main className="wrap page"><EmptyState page icon="alert" title="Something broke on this page" action={<button type="button" className="btn btn-main" onClick={() => window.location.assign('/')}>Go to the home page</button>}>Your bag and orders are safe. Reload the page or start again from home.</EmptyState></main>;
}

// Every full page load shares the key 'default', so tie that one to its address: coming back
// from eSewa must not reuse the scroll position of whichever page was left.
const scrollKey = ({ key, pathname, search }) => (key === 'default' ? pathname + search : key);

function Shell() {
  const { pathname, hash } = useLocation();
  const main = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!hash) main.current?.focus({ preventScroll: true });
  }, [pathname]);
  const workspace = /^\/(seller|admin)(\/|$)/.test(pathname);
  const focused = /^\/(products\/|checkout|login|register|forgot-password)/.test(pathname);
  return <div className={`app${focused ? '' : ' has-tabs'}${pathname.startsWith('/products/') ? ' has-buybar' : ''}`}>
    <a className="skip" href="#main">Skip to content</a>
    <Header />
    <main id="main" ref={main} tabIndex={-1}>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Auth mode="login" key="login" />} />
          <Route path="/register" element={<Auth mode="register" key="register" />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/cart" element={guard(<Cart />)} />
          <Route path="/checkout" element={guard(<Checkout />)} />
          <Route path="/checkout/payments" element={guard(<CheckoutPayments />)} />
          <Route path="/payment/result" element={guard(<PaymentResult />)} />
          <Route path="/orders" element={guard(<Orders />)} />
          <Route path="/orders/:id" element={guard(<OrderDetail />)} />
          <Route path="/profile" element={guard(<Profile />)} />
          <Route path="/wishlist" element={guard(<Wishlist />)} />
          <Route path="/seller" element={guard(<SellerOverview />, ['seller'])} />
          <Route path="/seller/products" element={guard(<SellerProducts />, ['seller'])} />
          <Route path="/seller/orders" element={guard(<SellerOrders />, ['seller'])} />
          <Route path="/seller/payments" element={guard(<SellerPayments />, ['seller'])} />
          <Route path="/admin" element={guard(<AdminOverview />, ['admin'])} />
          <Route path="/admin/orders" element={guard(<AdminOrders />, ['admin'])} />
          <Route path="/admin/catalog" element={guard(<AdminCatalog />, ['admin'])} />
          <Route path="/admin/categories" element={guard(<AdminCategories />, ['admin'])} />
          <Route path="/admin/users" element={guard(<AdminUsers />, ['admin'])} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </main>
    {!workspace && <Footer />}
    <TabBar />
    <HelpAssistant />
    <Toasts />
    <ScrollRestoration getKey={scrollKey} />
  </div>;
}

export default function App() {
  return <ShopProvider><Shell /></ShopProvider>;
}
