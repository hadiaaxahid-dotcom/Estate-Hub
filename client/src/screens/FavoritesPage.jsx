import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import EmptyState from '../components/EmptyState';
import PropertyCard from '../components/PropertyCard';

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/favorites').then(({ data }) => setFavorites(data.filter((item) => item.property))).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
  }, []);
  const remove = (propertyId, saved) => { if (!saved) setFavorites((current) => current.filter((item) => item.property?._id !== propertyId)); };

  if (loading) return <div className="screen-state"><span className="spinner" />Loading your saved homes…</div>;
  return <div className="workspace-page"><div className="workspace-heading"><div><span className="section-kicker">The ones that caught your eye</span><h1>Saved homes.</h1><p>Your shortlist is ready whenever you are.</p></div><Link to="/properties" className="button button-dark">Find another home <ArrowUpRight size={16} /></Link></div>{error && <div className="error-banner">{error}</div>}{favorites.length ? <div className="property-grid">{favorites.map((favorite) => <PropertyCard key={favorite._id} property={favorite.property} isFavorite onFavoriteChange={remove} />)}</div> : <EmptyState title="Your shortlist is waiting" message="Save a home while browsing, and find it again here." />}</div>;
}
