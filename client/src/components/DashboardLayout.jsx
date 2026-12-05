import { useState } from 'react';
import { Bell, Building2, ClipboardList, Heart, House, LayoutDashboard, LogOut, Menu, Plus, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

const tenantLinks = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/favorites', label: 'Saved homes', icon: Heart },
  { to: '/dashboard/inquiries', label: 'My requests', icon: ClipboardList },
  { to: '/dashboard/profile', label: 'My profile', icon: Settings },
];

const menuByRole = {
  user: tenantLinks,
  tenant: tenantLinks,
  owner: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/properties', label: 'My properties', icon: House },
    { to: '/dashboard/properties/new', label: 'List a property', icon: Plus },
    { to: '/dashboard/profile', label: 'My profile', icon: Settings },
  ],
  agent: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/properties', label: 'My listings', icon: House },
    { to: '/dashboard/properties/new', label: 'Add a property', icon: Plus },
    { to: '/dashboard/inquiries', label: 'Inquiries', icon: ClipboardList },
    { to: '/dashboard/profile', label: 'My profile', icon: Settings },
  ],
  admin: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/approvals', label: 'Listing approvals', icon: ShieldCheck },
    { to: '/dashboard/properties', label: 'All properties', icon: Building2 },
    { to: '/dashboard/properties/new', label: 'Add a property', icon: Plus },
    { to: '/dashboard/users', label: 'People', icon: Users },
    { to: '/dashboard/inquiries', label: 'All inquiries', icon: ClipboardList },
  ],
};

export default function DashboardLayout() {
  const { user, signOut } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const links = menuByRole[user?.role] || menuByRole.tenant;
  const closeDrawer = () => setDrawer(false);
  const logout = () => { signOut(); navigate('/', { replace: true }); };

  return (
    <div className="dashboard-shell">
      {drawer && <button className="drawer-scrim" aria-label="Close dashboard menu" onClick={closeDrawer} />}
      <aside className={`dashboard-sidebar ${drawer ? 'drawer-open' : ''}`}>
        <div className="dashboard-brand-row"><a href="/" className="brand"><span className="brand-mark">e</span><span>estate<span className="brand-accent">hub</span><small>YOUR PROPERTY SPACE</small></span></a><button className="plain-icon drawer-close" onClick={closeDrawer}><X /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="dashboard-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={closeDrawer}><Icon size={18} /><span>{label}</span>{label === 'Add a property' && <span className="nav-plus">+</span>}</NavLink>)}</nav>
        {user.role === 'agent' && <div className="sidebar-tip"><span>FOR AGENTS</span><b>Every good home<br />has a story.</b><p>Look after assigned listings and visit requests.</p></div>}
        <div className="sidebar-bottom">
          <NavLink to="/properties" className="browse-link"><House size={17} /> Browse homes</NavLink>
          <button className="sidebar-account" onClick={() => navigate('/dashboard/profile')}><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><span><b>{user.name}</b><small>{user.role === 'user' ? 'tenant' : user.role}</small></span><Bell size={16} className="account-bell" /></button>
          <button className="sidebar-logout" onClick={logout}><LogOut size={17} /> Sign out</button>
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar"><button className="dashboard-menu-toggle" onClick={() => setDrawer(true)} aria-label="Open dashboard menu"><Menu size={21} /></button><div className="topbar-crumb">EstateHub <span>/</span> <b>{links.find((item) => item.to === location.pathname)?.label || 'Your workspace'}</b></div><div className="topbar-actions"><span className="live-status"><i /> Live workspace</span><ThemeToggle /><NotificationBell /></div></header>
        <div className="dashboard-content"><Outlet /></div>
      </div>
    </div>
  );
}
