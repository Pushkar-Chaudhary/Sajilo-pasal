import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { responsiveImage } from '../lib/images.js';
import { sentence } from '../lib/format.js';
import { Icon, categoryIcon } from './Icon.jsx';

export function ProductImage({ src, alt = '', category, sizes = '(max-width: 700px) 50vw, 320px', eager = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) {
    return <span className="photo-blank" role={alt ? 'img' : undefined} aria-label={alt || undefined}><Icon name={categoryIcon(category)} size={40} /></span>;
  }
  return <img
    {...responsiveImage(src)}
    sizes={sizes}
    alt={alt}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    draggable="false"
    onError={() => setFailed(true)}
  />;
}

export function Field({ label, hint, name, type = 'text', wide = false, ...props }) {
  return <label className={`field${wide ? ' wide' : ''}`}>
    <span>{label}</span>
    <input name={name} type={type} {...props} />
    {hint && <small>{hint}</small>}
  </label>;
}

export function SelectField({ label, hint, options, placeholder, wide = false, ...props }) {
  return <label className={`field${wide ? ' wide' : ''}`}>
    <span>{label}</span>
    <select {...props}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map((option) => {
        const { value, label: text } = typeof option === 'string' ? { value: option, label: sentence(option) } : option;
        return <option key={value} value={value}>{text}</option>;
      })}
    </select>
    {hint && <small>{hint}</small>}
  </label>;
}

export function PasswordField({ label, name, ...props }) {
  const [visible, setVisible] = useState(false);
  return <label className="field">
    <span>{label}</span>
    <span className="field-control">
      <input name={name} type={visible ? 'text' : 'password'} {...props} />
      <button type="button" className="field-toggle" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible((current) => !current)}>
        {visible ? 'Hide' : 'Show'}
      </button>
    </span>
  </label>;
}

// Typing is only committed on blur or Enter; the steppers commit at once.
export function QuantityStepper({ value, max, onCommit, label, disabled = false }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    const parsed = Number.parseInt(draft, 10);
    if (!Number.isFinite(parsed) || parsed < 1) { setDraft(String(value)); return; }
    const clamped = Math.max(1, Math.min(parsed, max));
    setDraft(String(clamped));
    if (clamped !== value) onCommit(clamped);
  };
  return <div className="stepper" role="group" aria-label={label}>
    <button type="button" aria-label="Decrease quantity" disabled={disabled || value <= 1} onClick={() => onCommit(Math.min(value - 1, max))}><Icon name="minus" size={18} /></button>
    <input
      type="number"
      inputMode="numeric"
      min="1"
      max={max}
      value={draft}
      aria-label={label}
      disabled={disabled}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); commit(); } }}
    />
    <button type="button" aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onCommit(value + 1)}><Icon name="plus" size={18} /></button>
  </div>;
}

export function Pager({ page, pages, onPage, label = 'Pages' }) {
  if (!pages || pages <= 1) return null;
  return <nav className="pager" aria-label={label}>
    <button type="button" className="btn btn-line" disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon name="left" size={18} />Previous</button>
    <span>Page {page} of {pages}</span>
    <button type="button" className="btn btn-line" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<Icon name="right" size={18} /></button>
  </nav>;
}

const TONES = {
  PAID: 'good', DELIVERED: 'good', ACTIVE: 'good',
  CONFIRMED: 'info', PROCESSING: 'info', SHIPPED: 'info',
  PENDING: 'wait', HIDDEN: 'quiet', REFUNDED: 'quiet',
  FAILED: 'bad', CANCELLED: 'bad', SUSPENDED: 'bad'
};
export function Status({ value, prefix = '' }) {
  if (!value) return null;
  const text = value.toLowerCase();
  return <span className={`status status-${TONES[value.toUpperCase()] || 'quiet'}`}>{prefix ? `${prefix} ${text}` : sentence(text)}</span>;
}

export function Message({ tone = 'error', children }) {
  if (!children) return null;
  return <p className={`message message-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <Icon name={{ error: 'alert', ok: 'check' }[tone] || 'info'} size={20} /><span>{children}</span>
  </p>;
}

export function EmptyState({ icon = 'basket', title, children, action, page = false }) {
  return <div className="empty">
    <span className="empty-art" aria-hidden="true"><Icon name={icon} size={44} /></span>
    {page ? <h1>{title}</h1> : <h2>{title}</h2>}
    {children && <p>{children}</p>}
    {action}
  </div>;
}

export function ShopLink({ children = 'Browse the shop' }) {
  return <Link to="/shop" className="btn btn-main">{children}</Link>;
}

export function Loading({ label = 'Loading', rows = 3 }) {
  return <div className="loading-rows" role="status">
    <span className="sr-only">{label}…</span>
    {Array.from({ length: rows }, (_, index) => <span key={index} className="bone" aria-hidden="true" />)}
  </div>;
}

export function PageLoading() {
  return <div className="wrap page"><Loading label="Loading page" /></div>;
}

// First press arms the button, second press within four seconds runs the action.
export function ConfirmButton({ onConfirm, children, confirmLabel = 'Confirm', className = 'btn btn-line btn-small', ...props }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const press = () => {
    window.clearTimeout(timer.current);
    if (armed) {
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), 4000);
  };
  return <button type="button" className={`${className}${armed ? ' is-armed' : ''}`} onClick={press} onBlur={() => setArmed(false)} {...props} aria-label={armed ? undefined : props['aria-label']}>
    <span aria-live="polite">{armed ? confirmLabel : children}</span>
  </button>;
}

export function Dialog({ open, onClose, label, className = '', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog
    ref={ref}
    className={`dialog ${className}`}
    aria-label={label}
    onClose={onClose}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
  >
    {open && children}
  </dialog>;
}
