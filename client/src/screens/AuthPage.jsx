import { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getErrorMessage } from '../services/api';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { signIn, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get('role');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: ['owner', 'agent'].includes(requestedRole) ? requestedRole : 'tenant'
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await signIn({ email: form.email, password: form.password });
      const requestedPath = location.state?.from;
      navigate(requestedPath || '/dashboard', { replace: true });
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(isRegister && /already registered/i.test(message)
        ? 'This email already has an account. Sign in instead, or use “Forgot password?” to recover it.'
        : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-photo-panel"><Link to="/" className="brand brand-light"><span className="brand-mark">e</span><span>estate<span className="brand-accent">hub</span><small>PLACES WITH POSSIBILITY</small></span></Link><div className="auth-photo-copy"><span className="section-kicker">A place for your next chapter</span><h1>Home starts<br />with a <em>feeling.</em></h1><p>Make yourself at home. Find a place you love, or share one with someone who’s looking.</p><span className="auth-caption"><ShieldCheck size={17} /> A trusted community, built around you.</span></div><div className="auth-photo-caption">DHA · KARACHI · PAKISTAN</div></div>
      <div className="auth-form-wrap"><Link to="/" className="back-link auth-back"><ArrowLeft size={16} /> Back to EstateHub</Link><div className="auth-form-inner">
        <span className="section-kicker">{isRegister ? 'Join EstateHub' : 'Welcome back'}</span>
        <h2>{isRegister ? 'Let’s find your place.' : 'Good to have you back.'}</h2>
        <p className="auth-subtitle">{isRegister ? 'Join EstateHub to find a home, list a property, or help clients find theirs.' : 'Sign in to pick up where you left off.'}</p>
        {isRegister && <p className="visitor-note">{form.role === 'agent' ? 'Agents manage listings assigned to them and respond to tenant visit requests.' : form.role === 'owner' ? 'Owners submit properties for review. EstateHub assigns an agent before a listing goes public.' : 'Tenants can search homes, save favourites, and request property visits.'}</p>}
        {error && <div className="error-banner">{error}</div>}
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label>Full name<input required minLength={2} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
          {isRegister && <label>Account type<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="tenant">I'm looking for a home</option><option value="owner">I own a property</option><option value="agent">I'm a property agent</option></select></label>}
          <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
          {isRegister && <label>Phone number <span className="optional">(optional)</span><input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+92 300 0000000" /></label>}
          <label>Password<div className="password-field"><KeyRound size={17} /><input required minLength={isRegister && form.role === 'agent' ? 8 : 6} type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? `At least ${form.role === 'agent' ? 8 : 6} characters` : 'Enter your password'} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          {!isRegister && <div className="auth-extra"><Link to="/forgot-password">Forgot password?</Link></div>}
          <button className="button button-dark full-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : <>{isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></>}</button>
        </form>
        <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to EstateHub?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
        <div className="auth-security"><ShieldCheck size={16} /> Your information is private and secure.</div>
      </div></div>
    </main>
  );
}
