import { formatDateTime, money } from '../lib/format.js';
import { STEPS, isFinal, stepIndex } from '../lib/tracking.js';
import { Icon } from './Icon.jsx';
import { Ridges } from './Ridges.jsx';

function describe({ orderStatus, sellerName, shippingAddress, paymentMethod, total }) {
  const seller = sellerName || 'The seller';
  switch (orderStatus) {
    case 'CONFIRMED': return ['Order confirmed', `${seller} has the order and will start preparing it.`];
    case 'PROCESSING': return ['Being prepared', `${seller} is packing the order.`];
    case 'SHIPPED': return [`On its way to ${shippingAddress.city}`, `${seller} has sent the order.${paymentMethod === 'cash_on_delivery' ? ` Keep ${money(total)} in cash ready.` : ''}`];
    case 'DELIVERED': return ['Delivered', `The order reached ${shippingAddress.city}.`];
    default: return ['Waiting for payment', 'The seller starts once the eSewa payment is confirmed.'];
  }
}

function Truck() {
  return <svg className="truck" viewBox="0 0 76 46" width="76" height="46" aria-hidden="true" focusable="false">
    <g className="truck-body">
      <rect x="2" y="4" width="44" height="31" rx="4" fill="#ffb92e" />
      <path d="M2 22h44" stroke="#fff" strokeWidth="4" opacity=".75" />
      <path d="M48 13h12.5a4 4 0 0 1 3.3 1.8L72 26a4 4 0 0 1 .7 2.300V35H48z" fill="#fff" />
      <path d="M52 17h8l5.5 8.500H52z" fill="#7cc4c6" />
      <rect x="2" y="33" width="71" height="4" rx="2" fill="#dceeee" />
    </g>
    {[17, 59].map((x) => <g key={x} className="wheel"><circle cx={x} cy="38" r="7.5" fill="#0d2b30" stroke="#fff" strokeWidth="1.5" /><path d={`M${x - 4} 38h8M${x} 34v8`} stroke="#fff" strokeWidth="1.5" /></g>)}
  </svg>;
}

export function OrderTracker({ order }) {
  const status = order.orderStatus;
  if (status === 'CANCELLED') return <p className="message message-error"><Icon name="alert" size={20} /><span>This order was cancelled.</span></p>;
  const reached = stepIndex(status);
  const [title, detail] = describe(order);
  // Older orders have no history, so their steps simply show no time.
  const times = Object.fromEntries((order.statusHistory || []).map((entry) => [entry.status, entry.at]));
  const origin = order.items.find((item) => item.product?.location?.district)?.product.location.district;
  return <section className={`track track-${status.toLowerCase()}`} aria-label="Order tracking">
    <div className="track-scene">
      <Ridges />
      <div className="track-copy" role="status"><h2 key={title}>{title}</h2><p>{detail}</p></div>
      <div className="track-road" aria-hidden="true">
        <span className="track-stop"><Icon name="store" size={24} /></span>
        <span className="track-lane"><span className="track-move"><Truck />{status === 'PROCESSING' && <span className="track-parcel"><Icon name="box" size={20} /></span>}</span></span>
        <span className="track-stop track-home"><Icon name="home" size={24} /></span>
      </div>
      <div className="track-ends" aria-hidden="true"><span>{origin || 'Seller'}</span><span>{order.shippingAddress.city}</span></div>
    </div>
    <ol className="progress" aria-label="Order progress">
      {STEPS.map(([value, label], index) => <li key={value} style={{ '--i': index }} className={index <= reached ? 'is-done' : ''} aria-current={index === reached ? 'step' : undefined}>
        <span className="progress-dot" aria-hidden="true">{index <= reached && <Icon name="check" size={16} />}</span>
        <span>{label}{index <= reached && times[value] && <small>{formatDateTime(times[value])}</small>}</span>
      </li>)}
    </ol>
    {!isFinal(status) && <p className="track-note">The seller updates each step. This page refreshes by itself.</p>}
  </section>;
}

export function MiniTrack({ status }) {
  if (status === 'CANCELLED') return null;
  const reached = stepIndex(status);
  return <span className="mini-track" aria-hidden="true">{STEPS.map(([value], index) => <span key={value} style={{ '--i': index }} className={index <= reached ? 'is-done' : ''} />)}</span>;
}
