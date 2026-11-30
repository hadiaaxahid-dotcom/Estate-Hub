import { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestReset = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.resetToken) setToken(data.resetToken);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.post('/auth/reset-password', { token, password });
      setMessage(data.message);
      setToken('');
      setPassword('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return <main className="forgot-page"><Link to="/login" className="back-link"><ArrowLeft size={16} /> Back to sign in</Link><div className="forgot-card"><span className="forgot-icon"><KeyRound size={23} /></span><span className="section-kicker">Account recovery</span><h1>Let’s get you back in.</h1><p>Enter your email and we’ll help you reset your password.</p>{message && <div className="success-note">{message}</div>}{error && <div className="error-banner">{error}</div>}{!token ? <form onSubmit={requestReset}><label>Email address<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><button className="button button-dark full-button" disabled={busy}>{busy ? 'Checking…' : <>Continue <ArrowRight size={16} /></>}</button></form> : <form onSubmit={resetPassword}><label>Reset token<input required value={token} onChange={(event) => setToken(event.target.value)} /></label><label>New password<input required minLength={6} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" /></label><button className="button button-dark full-button" disabled={busy}>{busy ? 'Updating…' : 'Set new password'}</button></form>}<small>Password reset emails need a configured email provider. In development, the API returns a reset token directly.</small></div></main>;
}
