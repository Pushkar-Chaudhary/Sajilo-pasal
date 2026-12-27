import { useEffect, useState } from 'react';
import { request, send } from '../../lib/api.js';
import { formValues, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Workspace } from '../../components/Workspace.jsx';
import { ConfirmButton, Field, Loading, Message } from '../../components/ui.jsx';

export default function SellerPayments() {
  const { notify } = useShop();
  const [settings, setSettings] = useState(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useDocumentTitle('Seller payment account');
  useEffect(() => { request('/api/v1/payments/seller/esewa').then(setSettings).catch((err) => setError(err.message)); }, []);

  const apply = (result) => { setSettings(result); setVersion((current) => current + 1); };
  const save = async (event) => {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    setSaving(true);
    setError('');
    try {
      apply(await send('/api/v1/payments/seller/esewa', 'PUT', values));
      notify('eSewa is connected. Make a small live payment to confirm the details.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  const disconnect = async () => {
    setError('');
    try {
      const result = await send('/api/v1/payments/seller/esewa', 'DELETE');
      apply(result);
      notify(result.message || 'eSewa is disconnected.');
    } catch (err) {
      setError(err.message);
    }
  };

  return <Workspace area="seller" title="Seller payment account">
    <Message>{error}</Message>
    {!settings ? !error && <Loading label="Loading payment settings" /> : <div className="work-columns">
      <section>
        {settings.connected ? <p className="message message-ok"><Icon name="check" size={20} /><span>Connected to {settings.phoneNumber}, merchant {settings.merchantCode}</span></p> : <p className="lead">Connect eSewa so customers can pay you online. Until then, they can still order with cash on delivery.</p>}
        <form key={version} onSubmit={save} className="form">
          <Field label="eSewa mobile number" name="phoneNumber" type="tel" defaultValue={settings.phoneNumber || ''} placeholder="98XXXXXXXX" required maxLength="16" autoComplete="tel" />
          <Field label="eSewa merchant code" name="merchantCode" defaultValue={settings.merchantCode || ''} required maxLength="80" autoComplete="off" />
          <Field label={settings.connected ? 'New merchant API secret (optional)' : 'Merchant API secret'} name="merchantSecret" type="password" required={!settings.connected} minLength="8" maxLength="256" autoComplete="new-password" hint="Encrypted before it’s stored, and never shown again." />
          <div className="actions"><button className="btn btn-main" disabled={saving}>{saving ? 'Saving…' : settings.connected ? 'Update connection' : 'Connect eSewa'}</button>{settings.connected && <ConfirmButton className="btn btn-line" confirmLabel="Yes, disconnect" onConfirm={disconnect}>Disconnect</ConfirmButton>}</div>
        </form>
      </section>
      <section className="note">
        <h2>Where do I get the API secret?</h2>
        <ol>
          <li>Register or upgrade your eSewa account for merchant payments.</li>
          <li>Ask eSewa merchant support to enable ePay V2 and send your merchant code and API secret.</li>
          <li>Enter those details here.</li>
        </ol>
        <p><strong>Never enter your eSewa login password or PIN.</strong> Only enter a secret when you first connect or when eSewa gives you a new one.</p>
      </section>
    </div>}
  </Workspace>;
}
