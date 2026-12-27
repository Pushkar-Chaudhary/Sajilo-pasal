import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { send } from '../lib/api.js';
import { formValues, useDocumentTitle } from '../lib/format.js';
import { useShop } from '../lib/shop.jsx';
import { Icon } from '../components/Icon.jsx';
import { Ridges } from '../components/Ridges.jsx';
import { Field, Message, PasswordField } from '../components/ui.jsx';

const codeNotice = (result, fallback) => (result.devOtp ? `${result.message} (development code: ${result.devOtp})` : result.message || fallback);

export function AuthLayout({ children }) {
  return <div className="auth">
    <div className="auth-side" aria-hidden="true"><p className="wordmark" lang="ne">सजिलो पसल</p><p>Good things from across Nepal, bought straight from the people who grow and make them.</p><Ridges /></div>
    <section className="auth-panel">{children}</section>
  </div>;
}

export function CodeField({ label, ...props }) {
  return <label className="field field-code"><span>{label}</span><input name="otp" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={6} required {...props} /></label>;
}

export default function Auth({ mode }) {
  const { acceptAuth } = useShop();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() => location.state?.notice || '');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('form');
  const [details, setDetails] = useState(() => ({ name: '', email: '', password: '', role: params.get('role') === 'seller' ? 'seller' : 'buyer' }));
  const [otp, setOtp] = useState('');
  const isLogin = mode === 'login';
  useDocumentTitle(isLogin ? 'Log in' : 'Create account');

  const enter = (data) => {
    acceptAuth(data);
    const home = { seller: '/seller', admin: '/admin' }[data.user.role] || '/';
    navigate(location.state?.from || home, { replace: true });
  };
  const run = async (task) => {
    setLoading(true);
    setError('');
    setNotice('');
    try { await task(); } catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  const sendCode = ({ name, email }) => send('/api/v1/auth/send-registration-otp', 'POST', { name, email });

  const submit = (event) => {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    return run(async () => {
      if (isLogin) {
        enter(await send('/api/v1/auth/login', 'POST', values));
      } else if (step === 'form') {
        setDetails(values);
        const result = await sendCode(values);
        setStep('otp');
        setNotice(codeNotice(result, `We sent a code to ${values.email}.`));
      } else {
        enter(await send('/api/v1/auth/register', 'POST', { ...details, otp: otp.trim() }));
      }
    });
  };
  const resend = () => run(async () => setNotice(codeNotice(await sendCode(details), `We sent a new code to ${details.email}.`)));

  return <AuthLayout>
    <h1>{isLogin ? 'Welcome back' : step === 'otp' ? 'Check your email' : 'Create your account'}</h1>
    <p className="lead">{isLogin ? 'Log in to your bag, orders and wishlist.' : step === 'otp' ? `Enter the 6-digit code we sent to ${details.email}.` : 'We’ll email you a code to confirm it’s you.'}</p>
    <Message tone="note">{notice}</Message>
    <Message>{error}</Message>
    {!isLogin && step === 'otp' ? <form onSubmit={submit} className="form" key="otp">
      <CodeField label="Verification code" value={otp} onChange={(event) => setOtp(event.target.value)} autoFocus />
      <button className="btn btn-main btn-large" disabled={loading || otp.trim().length !== 6}>{loading ? 'Checking…' : 'Verify and create account'}</button>
      <div className="form-links"><button type="button" className="text-link" onClick={resend} disabled={loading}>Send a new code</button><button type="button" className="text-link" onClick={() => { setStep('form'); setError(''); setNotice(''); }} disabled={loading}>Edit my details</button></div>
    </form> : <form onSubmit={submit} className="form" key={mode}>
      {!isLogin && <>
        <fieldset className="choices choices-pair"><legend>I want to</legend>
          <label className="choice"><input type="radio" name="role" value="buyer" defaultChecked={details.role !== 'seller'} /><Icon name="bag" size={24} /><span><strong>Shop</strong><small>Buy from local sellers</small></span></label>
          <label className="choice"><input type="radio" name="role" value="seller" defaultChecked={details.role === 'seller'} /><Icon name="store" size={24} /><span><strong>Sell</strong><small>List my own products</small></span></label>
        </fieldset>
        <Field label="Your name" name="name" defaultValue={details.name} autoComplete="name" required maxLength="120" />
      </>}
      <Field label="Email address" name="email" type="email" defaultValue={details.email} autoComplete="email" required />
      <PasswordField label={isLogin ? 'Password' : 'Password (at least 8 characters)'} name="password" autoComplete={isLogin ? 'current-password' : 'new-password'} minLength="8" required />
      {isLogin && <Link to="/forgot-password" className="text-link">Forgot your password?</Link>}
      <button className="btn btn-main btn-large" disabled={loading}>{loading ? 'One moment…' : isLogin ? 'Log in' : 'Send my code'}</button>
    </form>}
    <p className="auth-switch">{isLogin ? 'New here?' : 'Already have an account?'} <Link to={isLogin ? '/register' : '/login'} state={location.state?.from ? { from: location.state.from } : undefined} onClick={() => { setStep('form'); setError(''); setNotice(''); }}>{isLogin ? 'Create an account' : 'Log in'}</Link></p>
  </AuthLayout>;
}
