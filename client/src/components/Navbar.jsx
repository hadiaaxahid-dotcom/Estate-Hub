import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const closeMenu = () => setMenuOpen(false);

  const logout = () => {
    signOut();
    closeMenu();
    navigate('/', { replace: true });
  };

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">e</span>
          <span>estate<span className="brand-accent">hub</span><small>PLACES WITH POSSIBILITY</small></span>
        </Link>
        <button className="mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={`main-nav ${menuOpen ? 'mobile-open' : ''}`}>
          <NavLink to="/" onClick={closeMenu}>Home</NavLink>
          <NavLink to="/properties" onClick={closeMenu}>Find a home</NavLink>
          {(!user || user.role === 'owner') && <NavLink to={user ? '/dashboard/properties/new' : '/register?role=owner'} onClick={closeMenu}>List your property</NavLink>}
          {user ? (
            <div className="nav-actions">
              <ThemeToggle />
              <NotificationBell />
              <Link to="/dashboard" className="nav-user" onClick={closeMenu}>
                <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
                <span>My workspace</span>
              </Link>
              <button className="nav-signout" onClick={logout}>Sign out</button>
            </div>
          ) : (
            <div className="nav-actions">
              <ThemeToggle />
              <Link className="nav-login" to="/login" onClick={closeMenu}>Log in</Link>
              <Link className="button button-dark nav-cta" to="/register" onClick={closeMenu}>Get started <ArrowUpRight size={16} /></Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
