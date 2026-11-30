import { ArrowUpRight, BedDouble, Heart, MapPin, MoveUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import Reveal from './Reveal';

const formatPrice = (price, purpose) => {
  const amount = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(price || 0);
  return `PKR ${amount}${purpose === 'Rent' ? ' / mo' : ''}`;
};

export default function PropertyCard({ property, isFavorite = false, onFavoriteChange }) {
  const { user } = useAuth();
  const [favorite, setFavorite] = useState(Boolean(property.isFavorite ?? isFavorite));
  const [error, setError] = useState('');
  const image = property.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1100&q=85';

  const toggleFavorite = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      setError('Sign in to save homes.');
      return;
    }
    try {
      if (favorite) await api.delete(`/favorites/${property._id}`);
      else await api.post(`/favorites/${property._id}`);
      setFavorite(!favorite);
      onFavoriteChange?.(property._id, !favorite);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  return (
    <Reveal as="article" className="property-card">
      <div className="property-image-wrap">
        <Link to={`/properties/${property._id}`} className="property-image-link">
          <img src={image} alt={property.title} className="property-image" loading="lazy" />
        </Link>
        <span className="property-tag">{property.purpose === 'Rent' ? 'For rent' : 'For sale'}</span>
        <button className={`favorite-button ${favorite ? 'favorited' : ''}`} onClick={toggleFavorite} aria-label={favorite ? 'Remove from saved homes' : 'Save home'}>
          <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="property-info">
        <div className="property-price-row"><strong>{formatPrice(property.price, property.purpose)}</strong><span>{property.propertyType}</span></div>
        <Link to={`/properties/${property._id}`} className="property-title">{property.title}</Link>
        <p className="property-location"><MapPin size={15} /> {property.location}, {property.city}</p>
        <div className="property-meta">
          <span><BedDouble size={16} /> {property.bedrooms || 0} beds</span>
          <span><span className="bath-icon">◒</span> {property.bathrooms || 0} baths</span>
          <span><MoveUpRight size={15} /> {new Intl.NumberFormat().format(property.area || 0)} {property.areaUnit || 'sq ft'}</span>
          <Link className="card-arrow" to={`/properties/${property._id}`} aria-label={`View ${property.title}`}><ArrowUpRight size={17} /></Link>
        </div>
        {error && <small className="card-error">{error}</small>}
      </div>
    </Reveal>
  );
}
