import { useState } from 'react';
import { Check, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', password: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    setError('');
    const payload = { name: form.name, phone: form.phone };
    if (form.password) payload.password = form.password;
    try {
      await api.put('/auth/profile', payload);
      await refreshUser();
      setForm((current) => ({ ...current, password: '' }));
      setNotice('Your profile has been updated.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const displayedRole = user.role === 'user' ? 'tenant' : user.role;
  return <div className="workspace-page"><div className="workspace-heading"><div><span className="section-kicker">A little about you</span><h1>Your profile.</h1><p>Keep your contact details current so the right people can reach you.</p></div></div><div className="profile-layout"><div className="profile-summary"><span className="profile-avatar"><UserRound size={27} /></span><h2>{user.name}</h2><p>{user.email}</p><span className={`role-chip role-${displayedRole}`}><ShieldCheck size={14} /> {displayedRole}</span><div className="profile-summary-note"><Check size={16} /> Account active</div></div><form className="profile-form" onSubmit={save}><span className="section-kicker">Personal details</span><h2>Make it yours.</h2>{notice && <div className="success-note">{notice}</div>}{error && <div className="error-banner">{error}</div>}<label>Full name<input required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email address<input disabled value={user.email} /><small>Email address cannot be changed here.</small></label><label>Phone number<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+92 300 0000000" /></label><label>New password <span className="optional">(leave blank to keep current password)</span><input minLength={6} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 6 characters" /></label><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></form></div></div>;
}
