import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { request, send } from './api.js';
import { flyToBag } from './motion.js';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

export function ShopProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [saved, setSaved] = useState(() => new Set());
  const [categories, setCategories] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [toasts, setToasts] = useState([]);
  const sessionGeneration = useRef(0);
  const toastId = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();
  const here = `${location.pathname}${location.search}`;

  const dismissToast = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const notify = useCallback((message, options = {}) => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((current) => [...current.slice(-1), { id, message, tone: 'ok', ...options }]);
    window.setTimeout(() => dismissToast(id), options.tone === 'error' ? 7000 : 4500);
  }, [dismissToast]);

  const acceptAuth = useCallback((data) => {
    sessionGeneration.current += 1;
    setUser(data.user);
    setLoading(false);
    setSessionError('');
  }, []);

  const logout = useCallback(async () => {
    const clear = () => {
      sessionGeneration.current += 1;
      setUser(null);
      setCartCount(0);
      setSaved(new Set());
      setToasts([]);
      setSessionError('');
      navigate('/');
    };
    try {
      await send('/api/v1/auth/logout', 'POST');
      clear();
    } catch (error) {
      if (error.status === 401) clear();
      else notify(error.message, { tone: 'error' });
    }
  }, [navigate, notify]);

  useEffect(() => {
    // Left behind by older versions of the storefront.
    localStorage.removeItem('sajilo-token');
    localStorage.removeItem('sajilo-user');
    const generation = sessionGeneration.current;
    let active = true;
    const current = () => active && generation === sessionGeneration.current;
    request('/api/v1/auth/me')
      .then((data) => { if (current()) setUser(data.user); })
      .catch((error) => { if (current() && error.status !== 401) setSessionError(error.message); })
      .finally(() => { if (current()) setLoading(false); });
    request('/api/v1/products/categories')
      .then((data) => { if (active) setCategories(data.categories || []); })
      .catch(() => {});
    request('/api/v1/products/locations')
      .then((data) => { if (active) setProvinces(data.provinces || []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const userId = user?._id || user?.id;
  useEffect(() => {
    if (!user || loading) return undefined;
    let active = true;
    request('/api/v1/users/cart')
      .then(({ cart = [] }) => { if (active) setCartCount(cart.reduce((sum, row) => sum + row.quantity, 0)); })
      .catch(() => { if (active) setCartCount(0); });
    request('/api/v1/users/wishlist')
      .then(({ wishlist = [] }) => { if (active) setSaved(new Set(wishlist.map((item) => String(item?._id || item)))); })
      .catch(() => {});
    return () => { active = false; };
  }, [Boolean(user), userId, loading]);

  const askToLogIn = useCallback((notice) => {
    navigate('/login', { state: { from: here, notice } });
  }, [navigate, here]);

  const addToBag = useCallback(async (product, { quantity = 1, source } = {}) => {
    if (!user) {
      askToLogIn('Log in to add items to your bag.');
      return false;
    }
    try {
      await send('/api/v1/users/cart', 'POST', { productId: product._id, quantity });
      setCartCount((count) => count + quantity);
      flyToBag(source);
      notify(`${product.name} is in your bag.`, { action: { label: 'View bag', to: '/cart' } });
      return true;
    } catch (error) {
      notify(error.message, { tone: 'error' });
      return false;
    }
  }, [user, askToLogIn, notify]);

  const buyNow = useCallback(async (product, quantity = 1) => {
    if (!user) {
      askToLogIn('Log in to buy this item.');
      return;
    }
    try {
      await send('/api/v1/users/cart', 'POST', { productId: product._id, quantity });
      setCartCount((count) => count + quantity);
      navigate('/checkout');
    } catch (error) {
      notify(error.message, { tone: 'error' });
    }
  }, [user, askToLogIn, navigate, notify]);

  const toggleSaved = useCallback(async (product) => {
    if (!user) {
      askToLogIn('Log in to save items for later.');
      return;
    }
    try {
      const { wishlist = [] } = await send(`/api/v1/users/wishlist/${product._id}`, 'POST', {});
      const next = new Set(wishlist.map((item) => String(item?._id || item)));
      setSaved(next);
      notify(next.has(String(product._id)) ? `${product.name} is in your wishlist.` : `${product.name} was removed from your wishlist.`);
    } catch (error) {
      notify(error.message, { tone: 'error' });
    }
  }, [user, askToLogIn, notify]);

  const value = useMemo(() => ({
    user, setUser, loading, sessionError, acceptAuth, logout,
    cartCount, setCartCount, saved, addToBag, buyNow, toggleSaved,
    categories, provinces, toasts, notify, dismissToast
  }), [user, loading, sessionError, acceptAuth, logout, cartCount, saved, addToBag, buyNow, toggleSaved, categories, provinces, toasts, notify, dismissToast]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
