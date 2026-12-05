import { useEffect, useState } from 'react';
import { ArrowUpRight, MessageCircle, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';

export default function InquiriesWorkspace() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [responses, setResponses] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const url = user.role === 'admin' ? '/admin/inquiries' : user.role === 'agent' ? '/inquiries/agent' : '/inquiries/my';
    api.get(url).then(({ data }) => setItems(data)).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
  }, [user.role]);

  const respond = async (item) => {
    const response = (responses[item._id] || '').trim();
    if (!response) return;
    setBusy(item._id);
    setError('');
    try {
      const { data } = await api.put(`/inquiries/${item._id}/respond`, { response, status: 'Contacted' });
      setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, ...data } : entry));
      setResponses((current) => ({ ...current, [item._id]: '' }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy('');
    }
  };

  const respondToVisit = async (item, visitStatus) => {
    setBusy(item._id);
    setError('');
    try {
      const { data } = await api.put(`/inquiries/${item._id}/respond`, {
        response: responses[item._id] || '',
        visitStatus
      });
      setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, ...data } : entry));
      setResponses((current) => ({ ...current, [item._id]: '' }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy('');
    }
  };

  if (loading) return <div className="screen-state"><span className="spinner" />Opening your conversations…</div>;
  return (
    <div className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">{user.role === 'admin' ? 'Community conversations' : 'Keep the conversation going'}</span><h1>{['tenant', 'user'].includes(user.role) ? 'My requests.' : user.role === 'admin' ? 'All inquiries.' : 'Your inquiries.'}</h1><p>{user.role === 'agent' ? 'Reply to questions and manage property visit requests.' : ['tenant', 'user'].includes(user.role) ? 'Track your conversations and property visit requests.' : 'Monitor inquiry activity across the marketplace.'}</p></div></div>
      {error && <div className="error-banner">{error}</div>}
      {items.length ? <div className="inquiry-list">{items.map((item) => {
        const counterpart = user.role === 'agent' ? item.user : item.agent;
        return <article className="inquiry-card" key={item._id}>
          <div className="inquiry-card-top"><div className="inquiry-person"><span className="activity-avatar">{counterpart?.name?.slice(0, 1) || 'E'}</span><span><b>{counterpart?.name || 'EstateHub member'}</b><small>{counterpart?.email || 'Conversation participant'}</small></span></div><span className={`status-pill status-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span></div>
          <div className="inquiry-property"><span><MessageCircle size={16} /> About</span><Link to={item.property?._id ? `/properties/${item.property._id}` : '/properties'}>{item.property?.title || 'Property listing'} <ArrowUpRight size={14} /></Link><small>{item.property?.location || ''}</small></div>
          {item.type === 'Visit' && <div className="visit-request-summary"><span>Preferred visit</span><b>{item.requestedVisitAt ? new Date(item.requestedVisitAt).toLocaleString() : 'Time not provided'}</b><span>Visit status</span><span className={`status-pill status-${(item.visitStatus || 'Requested').toLowerCase()}`}>{item.visitStatus || 'Requested'}</span></div>}
          <blockquote>{item.message}</blockquote>
          {item.response && <div className="agent-response"><span>Agent response</span><p>{item.response}</p></div>}
          <div className="inquiry-footer"><time>{new Date(item.createdAt).toLocaleString()}</time>{user.role === 'agent' && item.type === 'Visit' && item.visitStatus === 'Requested' && <div className="visit-agent-actions"><textarea value={responses[item._id] || ''} onChange={(event) => setResponses((current) => ({ ...current, [item._id]: event.target.value }))} placeholder="Optional note for the tenant…" /><div><button className="button button-dark" disabled={busy === item._id} onClick={() => respondToVisit(item, 'Confirmed')}>{busy === item._id ? 'Saving…' : 'Confirm visit'}</button><button className="button button-light" disabled={busy === item._id} onClick={() => respondToVisit(item, 'Declined')}>Decline</button></div></div>}{user.role === 'agent' && item.type !== 'Visit' && <div className="reply-form"><input value={responses[item._id] || ''} onChange={(event) => setResponses((current) => ({ ...current, [item._id]: event.target.value }))} placeholder="Write a thoughtful reply…" /><button className="button button-dark" disabled={busy === item._id || !responses[item._id]?.trim()} onClick={() => respond(item)}>{busy === item._id ? 'Sending…' : <>Reply <Send size={15} /></>}</button></div>}</div>
        </article>;
      })}</div> : <EmptyState title="No conversations yet" message={user.role === 'agent' ? 'Tenant inquiries and visit requests for your assigned listings will arrive here.' : 'Your messages and visit requests will be saved here.'} />}
    </div>
  );
}
