import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ArrowUpRight, Building2, MoveUpRight } from 'lucide-react';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import HomePage from './screens/HomePage';
import PropertiesPage from './screens/PropertiesPage';
import PropertyDetailsPage from './screens/PropertyDetailsPage';
import AuthPage from './screens/AuthPage';
import ForgotPasswordPage from './screens/ForgotPasswordPage';
import DashboardHome from './screens/DashboardHome';
import PropertiesWorkspace from './screens/PropertiesWorkspace';
import PropertyEditorPage from './screens/PropertyEditorPage';
import InquiriesWorkspace from './screens/InquiriesWorkspace';
import FavoritesPage from './screens/FavoritesPage';
import UsersWorkspace from './screens/UsersWorkspace';
import ProfilePage from './screens/ProfilePage';

const currentYear = new Date().getFullYear();

function SiteLayout() {
  return <><Navbar /><Outlet /><Footer /></>;
}

function Footer() {
  return <footer className="site-footer"><div className="footer-main content-width"><div className="footer-brand"><Link to="/" className="brand brand-light"><span className="brand-mark">e</span><span>estate<span className="brand-accent">hub</span><small>PLACES WITH POSSIBILITY</small></span></Link><p>Helping good people find<br />a place to call home.</p></div><div className="footer-links"><div><b>Explore</b><Link to="/properties">Find a home</Link><Link to="/login">Agent sign in</Link><Link to="/register">Create an account</Link></div><div><b>EstateHub</b><Link to="/">Our story</Link><Link to="/properties">Neighbourhoods</Link><Link to="/login">Sign in</Link></div><div><b>Say hello</b><a href="mailto:hello@estatehub.pk">hello@estatehub.pk</a><a href="tel:+92210000000">+92 21 0000 0000</a><span>Karachi · Lahore · Islamabad</span></div></div></div><div className="footer-bottom content-width"><span>© {currentYear} EstateHub. Made for finding home.</span><span>Thoughtful spaces. Better beginnings.</span><div><a href="mailto:hello@estatehub.pk" aria-label="Email EstateHub"><Building2 size={16} /></a><a href="https://linkedin.com" aria-label="LinkedIn"><ArrowUpRight size={16} /></a><a href="#top" aria-label="Back to top"><MoveUpRight size={16} /></a></div></div></footer>;
}

function NotFound() {
  return <main className="not-found"><span className="section-kicker">Looks like we took a wrong turn</span><h1>This place isn’t here.</h1><p>The page may have moved, but there are plenty of homes to explore.</p><Link to="/properties" className="button button-dark">Explore homes <ArrowUpRight size={16} /></Link></main>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/properties/:id" element={<PropertyDetailsPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/dashboard" element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route element={<ProtectedRoute roles={['tenant', 'user']} />}>
                <Route path="favorites" element={<FavoritesPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={['owner', 'agent', 'admin']} />}>
                <Route path="properties" element={<PropertiesWorkspace />} />
              </Route>
              <Route element={<ProtectedRoute roles={['owner', 'agent', 'admin']} />}>
                <Route path="properties/new" element={<PropertyEditorPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={['owner', 'agent']} />}>
                <Route path="properties/:id/edit" element={<PropertyEditorPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={['tenant', 'user', 'agent', 'admin']} />}>
                <Route path="inquiries" element={<InquiriesWorkspace />} />
              </Route>
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="approvals" element={<PropertiesWorkspace />} />
                <Route path="users" element={<UsersWorkspace />} />
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
