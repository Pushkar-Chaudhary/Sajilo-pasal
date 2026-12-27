import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { send } from '../lib/api.js';
import { formValues, useDocumentTitle } from '../lib/format.js';
import { Field, Message, PasswordField } from '../components/ui.jsx';
import { AuthLayout, CodeField } from './Auth.jsx';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  useDocumentTitle('Reset password');

  const requestCode = async (event) => {
    event.preventDefault();
    const value = formValues(event.currentTarget).email.trim();
    setLoading(true);
    setError('');
    try {
      const result = await send('/api/v1/auth/forgot-password', 'POST', { email: value });
      setEmail(value);
      setStep('reset');
      setNotice(result.devOtp ? `${result.message} (development code: ${result.devOtp})` : result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  const reset = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await send('/api/v1/auth/reset-password', 'POST', { email, otp: otp.trim(), newPassword });
      navigate('/login', { state: { notice: result.message || 'Your password was updated. Log in with your new password.' } });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return <AuthLayout>
    <h1>{step === 'email' ? 'Reset your password' : 'Choose a new password'}</h1>
    <p className="lead">{step === 'email' ? 'Enter your account email and we’ll send you a reset code.' : `Enter the 6-digit code we sent to ${email}.`}</p>
    <Message tone="note">{notice}</Message>
    <Message>{error}</Message>
    {step === 'email' ? <form onSubmit={requestCode} className="form" key="email">
      <Field label="Email address" name="email" type="email" autoComplete="email" defaultValue={email} required />
      <button className="btn btn-main btn-large" disabled={loading}>{loading ? 'Sending…' : 'Send reset code'}</button>
    </form> : <form onSubmit={reset} className="form" key="reset">
      <CodeField label="Reset code" value={otp} onChange={(event) => setOtp(event.target.value)} autoFocus />
      <PasswordField label="New password (at least 8 characters)" name="newPassword" minLength="8" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
      <button className="btn btn-main btn-large" disabled={loading || !otp.trim() || newPassword.length < 8}>{loading ? 'Updating…' : 'Update password'}</button>
      <button type="button" className="text-link" disabled={loading} onClick={() => { setStep('email'); setError(''); setNotice(''); }}>Use a different email</button>
    </form>}
    <p className="auth-switch"><Link to="/login">Back to log in</Link></p>
  </AuthLayout>;
}
