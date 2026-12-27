import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { request, send } from '../lib/api.js';
import { formValues, useDocumentTitle } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { AccountShell } from '../components/AccountShell.jsx';
import { Icon } from '../components/Icon.jsx';
import { OrderRow } from '../components/OrderRow.jsx';
import { ConfirmButton, Field, Message } from '../components/ui.jsx';

export default function Profile() {
  const { user, setUser, notify } = useShop();
  const navigate = useNavigate();
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const [roleError, setRoleError] = useState('');
  const [saving, setSaving] = useState(false);
  useDocumentTitle('Your profile');
  useEffect(() => {
    request('/api/v1/orders/my-orders?limit=3').then((data) => setRecent((data.orders || []).slice(0, 3))).catch(() => {});
  }, []);

  const save = async (event) => {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    setSaving(true);
    setError('');
    try {
      const data = await send('/api/v1/users/profile', 'PUT', values);
      setUser(data.user);
      notify('Your details are up to date.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const selling = user.role === 'seller';
  const switchRole = async () => {
    const role = selling ? 'buyer' : 'seller';
    setRoleError('');
    try {
      const data = await send('/api/v1/users/role', 'PATCH', { role });
      setUser(data.user);
      notify(selling ? 'You’re in buyer mode. Your listings are hidden until you switch back.' : 'You’re in seller mode. Any earlier listings are visible again.');
      if (role === 'seller') navigate('/seller');
    } catch (err) {
      setRoleError(err.message);
    }
  };

  return <AccountShell>
    <h1>Hello, {user.name.split(' ')[0]}</h1>
    {recent.length > 0 && <section>
      <div className="section-head"><h2>Recent orders</h2><Link className="text-link" to="/orders">See all<Icon name="arrow" size={18} /></Link></div>
      <ul className="order-list">{recent.map((order, index) => <OrderRow key={order._id} order={order} index={index} />)}</ul>
    </section>}
    <section>
      <h2>Your details</h2>
      <form onSubmit={save} className="form-grid">
        <Field label="Full name" name="name" defaultValue={user.name} required autoComplete="name" maxLength="120" />
        <Field label="Email address" name="email" type="email" defaultValue={user.email} required autoComplete="email" />
        <Field label="Phone number" name="phone" type="tel" defaultValue={user.phone || ''} autoComplete="tel" maxLength="20" />
        <Field label="Address" name="address" defaultValue={user.address || ''} autoComplete="street-address" maxLength="240" hint="Filled in for you at checkout." />
        <div className="wide"><Message>{error}</Message><button className="btn btn-main" disabled={saving}>{saving ? 'Saving…' : 'Save details'}</button></div>
      </form>
    </section>
    {user.role !== 'admin' && <section className="mode">
      <Icon name={selling ? 'bag' : 'store'} size={30} />
      <div><h2>{selling ? 'Switch to buyer mode' : 'Want to sell here?'}</h2><p>{selling ? 'This hides your products until you switch back. Finish any open seller orders first.' : 'Switch to seller mode to list products and take orders. You can still shop.'}</p><Message>{roleError}</Message></div>
      {selling ? <ConfirmButton className="btn btn-line" confirmLabel="Yes, hide my listings" onConfirm={switchRole}>Switch to buyer</ConfirmButton> : <button type="button" className="btn btn-main" onClick={switchRole}>Switch to seller</button>}
    </section>}
  </AccountShell>;
}
