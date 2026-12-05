import { useEffect, useState } from 'react';
import { Search, ShieldCheck, UserPlus, UserX, X } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';

export default function UsersWorkspace() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [agentDialogOpen, setAgentDialogOpen] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [agentError, setAgentError] = useState('');
  const [notice, setNotice] = useState('');
  const [agentForm, setAgentForm] = useState({ name: '', email: '', password: '', phone: '' });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (role !== 'all') params.role = role;
      api.get('/admin/users', { params }).then(({ data }) => { if (active) setUsers(data); }).catch((requestError) => { if (active) setError(getErrorMessage(requestError)); }).finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search, role]);

  const toggle = async (user) => {
    try {
      const { data } = await api.put(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      setUsers((current) => current.map((item) => item._id === user._id ? data : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  const createAgent = async (event) => {
    event.preventDefault();
    setAgentError('');
    setSavingAgent(true);
    try {
      const { data } = await api.post('/admin/agents', agentForm);
      setUsers((current) => [data, ...current]);
      setRole('agent');
      setSearch('');
      setAgentForm({ name: '', email: '', password: '', phone: '' });
      setAgentDialogOpen(false);
      setNotice(`Agent account created for ${data.email}.`);
    } catch (requestError) {
      setAgentError(getErrorMessage(requestError));
    } finally {
      setSavingAgent(false);
    }
  };

  if (loading) return <div className="screen-state"><span className="spinner" />Loading people…</div>;
  return (
    <div className="workspace-page">
      <div className="workspace-heading">
        <div><span className="section-kicker">The people who make it home</span><h1>Community.</h1><p>Manage tenant, owner, and agent accounts. Owner listings need an agent before publication.</p></div>
        <button className="button button-dark" onClick={() => { setAgentError(''); setAgentDialogOpen(true); }}><UserPlus size={16} /> Create agent account</button>
      </div>
      {error && <div className="error-banner">{error}</div>}
      {notice && <div className="success-banner">{notice}</div>}
      <div className="people-toolbar">
        <label className="people-search"><Search size={17} /><input placeholder="Search by name or email" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select value={role} onChange={(event) => setRole(event.target.value)}><option value="all">All accounts</option><option value="tenant">Tenants</option><option value="owner">Owners</option><option value="agent">Agents</option><option value="admin">Admins</option></select>
      </div>
      {users.length ? <div className="people-table-wrap"><table className="people-table"><thead><tr><th>PERSON</th><th>ROLE</th><th>JOINED</th><th>ACCOUNT</th><th /></tr></thead><tbody>{users.map((person) => { const displayedRole = person.role === 'user' ? 'tenant' : person.role; return <tr key={person._id}><td><span className="person-cell"><span className="avatar">{person.name?.slice(0, 1)}</span><span><b>{person.name}</b><small>{person.email}</small></span></span></td><td><span className={`role-chip role-${displayedRole}`}><ShieldCheck size={13} /> {displayedRole}</span></td><td>{new Date(person.createdAt).toLocaleDateString()}</td><td><span className={`account-state ${person.isActive ? 'active' : 'blocked'}`}><i /> {person.isActive ? 'Active' : 'Blocked'}</span></td><td>{person.role === 'admin' ? <span className="account-protected">Protected</span> : <button className={`account-toggle ${person.isActive ? '' : 'restore'}`} onClick={() => toggle(person)}>{person.isActive ? <><UserX size={15} /> Deactivate</> : <><ShieldCheck size={15} /> Reactivate</>}</button>}</td></tr>; })}</tbody></table></div> : <EmptyState title="No matching accounts" message="Try another search or account type." />}
      {agentDialogOpen && <div className="agent-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAgentDialogOpen(false); }}>
        <form className="agent-dialog" onSubmit={createAgent} role="dialog" aria-modal="true" aria-labelledby="create-agent-title">
          <div className="agent-dialog-heading"><span className="section-kicker">Admin invitation</span><button type="button" className="plain-icon" aria-label="Close dialog" onClick={() => setAgentDialogOpen(false)}><X size={18} /></button></div>
          <h2 id="create-agent-title">Create an agent account.</h2>
          <p>Agents can also sign up themselves. Listings still need review before they go public.</p>
          {agentError && <div className="error-banner">{agentError}</div>}
          <label>Full name<input required maxLength={100} value={agentForm.name} onChange={(event) => setAgentForm({ ...agentForm, name: event.target.value })} /></label>
          <label>Email address<input required type="email" autoComplete="email" value={agentForm.email} onChange={(event) => setAgentForm({ ...agentForm, email: event.target.value })} /></label>
          <label>Temporary password<input required type="password" minLength={8} autoComplete="new-password" value={agentForm.password} onChange={(event) => setAgentForm({ ...agentForm, password: event.target.value })} /><small>At least 8 characters.</small></label>
          <label>Phone <span className="optional">(optional)</span><input type="tel" value={agentForm.phone} onChange={(event) => setAgentForm({ ...agentForm, phone: event.target.value })} /></label>
          <button className="button button-dark" type="submit" disabled={savingAgent}>{savingAgent ? 'Creating account…' : 'Create agent account'}</button>
        </form>
      </div>}
    </div>
  );
}
