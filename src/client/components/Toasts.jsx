import { Link } from 'react-router-dom';
import { useShop } from '../lib/shop.jsx';
import { Icon } from './Icon.jsx';

export function Toasts() {
  const { toasts, dismissToast } = useShop();
  return <div className="toasts" role="status" aria-live="polite">
    {toasts.map((toast) => <div key={toast.id} className={`toast toast-${toast.tone}`}>
      <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={20} />
      <span>{toast.message}</span>
      {toast.action && <Link to={toast.action.to} onClick={() => dismissToast(toast.id)}>{toast.action.label}</Link>}
      <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss message"><Icon name="close" size={18} /></button>
    </div>)}
  </div>;
}
