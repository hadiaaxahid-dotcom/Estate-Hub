import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Edit3, Trash2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';

const money = (value) => `PKR ${new Intl.NumberFormat('en-PK').format(value || 0)}`;

export default function PropertiesWorkspace() {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user.role === 'admin';
  const isOwner = user.role === 'owner';
  const approvalsOnly = location.pathname.endsWith('/approvals');
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [selectedFilter, setSelectedFilter] = useState(null);
  const filter = selectedFilter || (approvalsOnly ? 'Pending' : 'All');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(isAdmin ? '/admin/properties' : '/properties/mine'),
      isAdmin ? api.get('/admin/agents') : Promise.resolve({ data: [] })
    ])
      .then(([propertyResponse, agentResponse]) => {
        if (!active) return;
        setProperties(propertyResponse.data);
        setAgents(agentResponse.data);
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAdmin]);

  const visible = useMemo(() => filter === 'All' ? properties : properties.filter((item) => item.status === filter), [filter, properties]);

  const changeStatus = async (property, status) => {
    setBusyId(property._id);
    setError('');
    try {
      if (isAdmin && status === 'Approved') await api.put(`/admin/properties/${property._id}/approve`);
      else if (isAdmin && status === 'Rejected') await api.put(`/admin/properties/${property._id}/reject`);
      else await api.put(`/properties/${property._id}`, { status });
      setProperties((current) => current.map((item) => item._id === property._id ? { ...item, status } : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  };

  const assignAgent = async (property, agentId) => {
    if (!agentId) return;
    setBusyId(property._id);
    setError('');
    try {
      const { data } = await api.put(`/admin/properties/${property._id}/assign-agent`, { agentId });
      setProperties((current) => current.map((item) => item._id === property._id ? data : item));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  };

  const remove = async (property) => {
    if (!window.confirm(`Delete “${property.title}”? This cannot be undone.`)) return;
    setBusyId(property._id);
    try {
      await api.delete(isAdmin ? `/admin/properties/${property._id}` : `/properties/${property._id}`);
      setProperties((current) => current.filter((item) => item._id !== property._id));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  };

  const title = approvalsOnly ? 'Listing approvals' : isAdmin ? 'All properties' : isOwner ? 'My properties' : 'My listings';
  if (loading) return <div className="screen-state"><span className="spinner" />Loading properties…</div>;
  return (
    <div className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">{isAdmin ? 'Keep the marketplace thoughtful' : isOwner ? 'Your properties, in one place' : 'Your assigned listings'}</span><h1>{title}.</h1><p>{approvalsOnly ? 'Assign an active agent, then review each owner listing before it goes public.' : isAdmin ? 'Review property activity and agent assignments across EstateHub.' : isOwner ? 'Track each listing, its review, and the agent assigned to manage it.' : 'Manage the properties assigned to you and help tenants arrange visits.'}</p></div>{(!isAdmin || !approvalsOnly) && <Link to="/dashboard/properties/new" className="button button-dark"><span>+</span> Add a property</Link>}</div>
      {error && <div className="error-banner">{error}</div>}
      <div className="workspace-toolbar"><div className="status-filters">{['All', 'Pending', 'Approved', 'Rejected', 'Sold', 'Rented'].map((status) => <button key={status} className={filter === status ? 'active' : ''} onClick={() => setSelectedFilter(status)}>{status}{status === 'Pending' && <span>{properties.filter((item) => item.status === 'Pending').length}</span>}</button>)}</div><span className="table-count">{visible.length} {visible.length === 1 ? 'property' : 'properties'}</span></div>
      {visible.length ? <div className="management-list">{visible.map((item) => <article className="management-card" key={item._id}>
        <img src={item.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=500&q=80'} alt="" />
        <div className="management-info"><div className="management-title-row"><Link to={`/properties/${item._id}`}><h3>{item.title}</h3><ArrowUpRight size={15} /></Link><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span></div><p>{item.location}, {item.city} · {item.propertyType} · {item.purpose}</p><div className="management-meta"><b>{money(item.price)}{item.purpose === 'Rent' ? ' / mo' : ''}</b>{isAdmin && <span>{item.owner ? `Owner: ${item.owner.name}` : `Listed by ${item.agent?.name || 'Unknown agent'}`}</span>}{(isAdmin || isOwner) && <span>Agent: {item.agent?.name || 'Not assigned'}</span>}<time>{new Date(item.createdAt).toLocaleDateString()}</time></div></div>
        <div className="management-controls">
          {isAdmin && <label className="agent-assignment">Agent<select aria-label={`Assign agent to ${item.title}`} value={item.agent?._id || ''} disabled={busyId === item._id} onChange={(event) => assignAgent(item, event.target.value)}><option value="">Unassigned</option>{agents.map((agent) => <option key={agent._id} value={agent._id}>{agent.name}</option>)}</select></label>}
          {!isAdmin && <Link className="small-icon-button" to={`/dashboard/properties/${item._id}/edit`} title="Edit listing"><Edit3 size={16} /></Link>}
          {isAdmin && item.status === 'Pending' && <><button disabled={busyId === item._id || !item.agent} className="small-icon-button approve" title={item.agent ? 'Approve' : 'Assign an agent before approval'} onClick={() => changeStatus(item, 'Approved')}><Check size={17} /></button><button disabled={busyId === item._id} className="small-icon-button reject" title="Reject" onClick={() => changeStatus(item, 'Rejected')}><X size={17} /></button></>}
          {!isAdmin && item.status === 'Approved' && <button className="small-icon-button" title="Mark as sold" onClick={() => changeStatus(item, item.purpose === 'Rent' ? 'Rented' : 'Sold')}><Check size={17} /></button>}
          <button disabled={busyId === item._id} className="small-icon-button delete" title="Delete listing" onClick={() => remove(item)}><Trash2 size={16} /></button>
        </div>
      </article>)}</div> : <EmptyState title={filter === 'Pending' ? 'No listings waiting for review' : 'No properties in this view'} message={isAdmin ? 'New agent submissions will appear here.' : 'Add a property when you’re ready to share it.'} />}
    </div>
  );
}
