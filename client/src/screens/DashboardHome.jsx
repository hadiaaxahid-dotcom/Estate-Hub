import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Building2, ClipboardList, Heart, House, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';
import PropertyCard from '../components/PropertyCard';

const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function DashboardHome() {
  const { user } = useAuth();
  const isTenant = ['tenant', 'user'].includes(user.role);
  const [stats, setStats] = useState(null);
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const requests = user.role === 'admin'
      ? [api.get('/admin/dashboard'), api.get('/admin/properties'), api.get('/admin/inquiries')]
      : user.role === 'agent'
        ? [api.get('/properties/mine'), api.get('/inquiries/agent')]
        : user.role === 'owner'
          ? [api.get('/properties/mine')]
          : [api.get('/favorites'), api.get('/inquiries/my'), api.get('/properties', { params: { limit: 3 } })];
    Promise.all(requests)
      .then((responses) => {
        if (!active) return;
        if (user.role === 'admin') {
          setStats(responses[0].data);
          setProperties(responses[1].data.slice(0, 4));
          setInquiries(responses[2].data.slice(0, 4));
        } else if (user.role === 'agent') {
          setProperties(responses[0].data);
          setInquiries(responses[1].data);
        } else if (user.role === 'owner') {
          setProperties(responses[0].data);
        } else if (isTenant) {
          setFavorites(responses[0].data);
          setInquiries(responses[1].data);
          setProperties(responses[2].data.properties || []);
        }
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isTenant, user.role]);

  const greeting = `Welcome back, ${user.name?.split(' ')[0]}.`;
  if (loading) return <div className="screen-state"><span className="spinner" />Getting your workspace ready…</div>;

  if (user.role === 'admin') return (
    <div className="dashboard-home">
      <div className="workspace-heading"><div><span className="section-kicker">Your EstateHub overview</span><h1>{greeting}</h1><p>Here’s what’s happening across the marketplace today.</p></div><Link to="/dashboard/approvals" className="button button-dark">Review listings <ArrowRight size={16} /></Link></div>
      {error && <div className="error-banner">{error}</div>}
      <div className="stat-grid admin-stats">{[
        ['Tenants', stats?.totalTenants, Users, 'People finding their place'],
        ['Property owners', stats?.totalOwners, Building2, 'People listing their homes'],
        ['Local agents', stats?.totalAgents, Building2, 'Helping make it happen'],
        ['Need your review', stats?.pendingProperties, ClipboardList, 'Listings awaiting approval'],
      ].map(([label, value, Icon, note]) => <div className="stat-card" key={label}><span className="stat-icon"><Icon size={19} /></span><small>{label}</small><strong>{value ?? '—'}</strong><span className="stat-note">{note}</span></div>)}</div>
      <div className="workspace-columns"><section className="workspace-panel"><div className="panel-heading"><div><span className="section-kicker">Review queue</span><h2>Latest listings</h2></div><Link to="/dashboard/approvals" className="text-link">See all <ArrowUpRight size={16} /></Link></div>{properties.length ? <div className="compact-property-list">{properties.map((item) => <div className="compact-row" key={item._id}><span className="mini-home"><House size={18} /></span><span><b>{item.title}</b><small>{item.city} · {item.agent?.name || 'Agent'}</small></span><span className={`status-pill status-${item.status?.toLowerCase()}`}>{item.status}</span></div>)}</div> : <EmptyState title="No listings yet" />}</section><section className="workspace-panel"><div className="panel-heading"><div><span className="section-kicker">Across the community</span><h2>Recent inquiries</h2></div><Link to="/dashboard/inquiries" className="text-link">See all <ArrowUpRight size={16} /></Link></div>{inquiries.length ? inquiries.map((item) => <div className="activity-row" key={item._id}><span className="activity-avatar">{item.user?.name?.slice(0, 1) || 'U'}</span><span><b>{item.user?.name || 'Customer'}</b><small>asked about {item.property?.title || 'a property'}</small></span><time>{formatDate(item.createdAt)}</time></div>) : <EmptyState title="No conversations yet" />}</section></div>
    </div>
  );

  if (user.role === 'agent') return (
    <div className="dashboard-home">
      <div className="workspace-heading"><div><span className="section-kicker">Your agent workspace</span><h1>{greeting}</h1><p>Keep your listings moving and your conversations close.</p></div><Link to="/dashboard/properties/new" className="button button-dark"><Plus size={17} /> Add a property</Link></div>
      {error && <div className="error-banner">{error}</div>}
      <div className="stat-grid"><div className="stat-card"><span className="stat-icon"><House size={19} /></span><small>Your listings</small><strong>{properties.length}</strong><span className="stat-note">Across every status</span></div><div className="stat-card"><span className="stat-icon"><ClipboardList size={19} /></span><small>New inquiries</small><strong>{inquiries.filter((item) => item.status === 'New').length}</strong><span className="stat-note">Ready for your reply</span></div><div className="stat-card"><span className="stat-icon"><Building2 size={19} /></span><small>Live properties</small><strong>{properties.filter((item) => item.status === 'Approved').length}</strong><span className="stat-note">Visible to home seekers</span></div></div>
      <div className="workspace-columns"><section className="workspace-panel"><div className="panel-heading"><div><span className="section-kicker">Your portfolio</span><h2>Recent listings</h2></div><Link to="/dashboard/properties" className="text-link">Manage all <ArrowUpRight size={16} /></Link></div>{properties.length ? <div className="compact-property-list">{properties.slice(0, 5).map((item) => <div className="compact-row" key={item._id}><span className="mini-home"><House size={18} /></span><span><b>{item.title}</b><small>{item.city} · PKR {new Intl.NumberFormat('en-PK').format(item.price)}</small></span><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span></div>)}</div> : <EmptyState title="Your first listing starts here" message="Add a property and our team will review it before it goes live." />}</section><section className="workspace-panel"><div className="panel-heading"><div><span className="section-kicker">Your conversations</span><h2>Latest inquiries</h2></div><Link to="/dashboard/inquiries" className="text-link">Open inbox <ArrowUpRight size={16} /></Link></div>{inquiries.length ? inquiries.slice(0, 5).map((item) => <div className="activity-row" key={item._id}><span className="activity-avatar">{item.user?.name?.slice(0, 1) || 'C'}</span><span><b>{item.user?.name || 'Home seeker'}</b><small>{item.property?.title || 'Property inquiry'}</small></span><span className={`status-pill status-${item.status.toLowerCase().replace(' ', '-')}`}>{item.status}</span></div>) : <EmptyState title="Your inbox is quiet" message="New customer inquiries will show up here." />}</section></div>
    </div>
  );

  if (user.role === 'owner') return (
    <div className="dashboard-home">
      <div className="workspace-heading"><div><span className="section-kicker">Your owner workspace</span><h1>{greeting}</h1><p>Keep track of your property listings and the agents looking after them.</p></div><Link to="/dashboard/properties/new" className="button button-dark"><Plus size={17} /> List a property</Link></div>
      {error && <div className="error-banner">{error}</div>}
      <div className="stat-grid"><div className="stat-card"><span className="stat-icon"><House size={19} /></span><small>Your properties</small><strong>{properties.length}</strong><span className="stat-note">Across every status</span></div><div className="stat-card"><span className="stat-icon"><ClipboardList size={19} /></span><small>In review</small><strong>{properties.filter((item) => item.status === 'Pending').length}</strong><span className="stat-note">Waiting for approval</span></div><div className="stat-card"><span className="stat-icon"><Users size={19} /></span><small>Agent assigned</small><strong>{properties.filter((item) => item.agent).length}</strong><span className="stat-note">Ready to manage visits</span></div></div>
      <section className="workspace-panel"><div className="panel-heading"><div><span className="section-kicker">Your portfolio</span><h2>Recent properties</h2></div><Link to="/dashboard/properties" className="text-link">Manage all <ArrowUpRight size={16} /></Link></div>{properties.length ? <div className="compact-property-list">{properties.slice(0, 6).map((item) => <div className="compact-row" key={item._id}><span className="mini-home"><House size={18} /></span><span><b>{item.title}</b><small>{item.city} · {item.agent?.name || 'Agent assignment pending'}</small></span><span className={`status-pill status-${item.status.toLowerCase()}`}>{item.status}</span></div>)}</div> : <EmptyState title="Your first property starts here" message="Submit a listing and EstateHub will review it and assign an agent." />}</section>
    </div>
  );

  return (
    <div className="dashboard-home">
      <div className="workspace-heading"><div><span className="section-kicker">Your personal space</span><h1>{greeting}</h1><p>All the places you love, together in one place.</p></div><Link to="/properties" className="button button-dark">Explore homes <ArrowRight size={16} /></Link></div>
      {error && <div className="error-banner">{error}</div>}
      <div className="stat-grid"><div className="stat-card"><span className="stat-icon"><Heart size={19} /></span><small>Saved homes</small><strong>{favorites.length}</strong><span className="stat-note">Your shortlist, all here</span></div><div className="stat-card"><span className="stat-icon"><ClipboardList size={19} /></span><small>Conversations</small><strong>{inquiries.length}</strong><span className="stat-note">With local property agents</span></div></div>
      <section className="workspace-panel dashboard-favorites"><div className="panel-heading"><div><span className="section-kicker">The ones that caught your eye</span><h2>Your saved places</h2></div><Link to="/dashboard/favorites" className="text-link">View saved homes <ArrowUpRight size={16} /></Link></div>{favorites.length ? <div className="property-grid">{favorites.slice(0, 3).map((favorite) => favorite.property && <PropertyCard key={favorite._id} property={favorite.property} isFavorite onFavoriteChange={(id, saved) => !saved && setFavorites((current) => current.filter((item) => item.property?._id !== id))} />)}</div> : <EmptyState title="Your shortlist is waiting" message="Save a home while browsing, and find it again here." />}</section>
      <section className="recommendations"><div className="panel-heading"><div><span className="section-kicker">A little inspiration</span><h2>Recently listed homes</h2></div><Link to="/properties" className="text-link">Browse homes <ArrowUpRight size={16} /></Link></div>{properties.length ? <div className="property-grid">{properties.map((property) => <PropertyCard key={property._id} property={property} />)}</div> : <EmptyState title="New homes are coming" />}</section>
    </div>
  );
}
