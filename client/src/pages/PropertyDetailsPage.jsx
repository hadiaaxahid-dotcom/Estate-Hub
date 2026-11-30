import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BedDouble, Check, Heart, MapPin, MoveUpRight, Phone, Send } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import PropertyCard from '../components/PropertyCard';

const price = (value, purpose) => `PKR ${new Intl.NumberFormat('en-PK').format(value || 0)}${purpose === 'Rent' ? ' / month' : ''}`;

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    const detailEndpoint = user && ['agent', 'admin'].includes(user.role)
      ? `/properties/mine/${id}`
      : `/properties/${id}`;
    Promise.all([api.get(detailEndpoint), api.get('/properties', { params: { limit: 3, sort: 'newest' } })])
      .then(([detail, related]) => {
        if (!active) return;
        setProperty(detail.data);
        setSimilar((related.data.properties || []).filter((item) => item._id !== id).slice(0, 3));
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); });
    return () => { active = false; };
  }, [id, user, authLoading]);

  const sendInquiry = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/properties/${id}` } });
      return;
    }
    setSending(true);
    try {
      await api.post('/inquiries', { propertyId: id, message });
      setNotice('Your message is on its way. The agent will be in touch.');
      setMessage('');
    } catch (requestError) {
      setNotice(getErrorMessage(requestError));
    } finally {
      setSending(false);
    }
  };

  const saveProperty = async () => {
    if (!user) return navigate('/login');
    try {
      await api.post(`/favorites/${id}`);
      setNotice('Saved to your favourites.');
    } catch (requestError) {
      setNotice(getErrorMessage(requestError));
    }
  };

  if (error) return <main className="content-width detail-error"><Link to="/properties" className="text-link"><ArrowLeft size={16} /> Back to homes</Link><div className="error-banner">{error}</div></main>;
  if (!property) return <main className="content-width"><div className="detail-skeleton" /></main>;
  const images = property.images?.length ? property.images : ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85'];

  return (
    <main className="content-width details-page">
      <Link to="/properties" className="back-link"><ArrowLeft size={16} /> All homes</Link>
      <div className="details-heading"><div><span className="property-tag inline-tag">{property.purpose === 'Rent' ? 'For rent' : 'For sale'}</span><h1>{property.title}</h1><p><MapPin size={17} /> {property.address}, {property.city}</p></div><div className="details-price">{price(property.price, property.purpose)}<button className="save-detail" onClick={saveProperty}><Heart size={16} /> Save home</button></div></div>
      <div className="gallery-grid"><img src={images[0]} alt={property.title} />{images.slice(1, 5).map((image, index) => <img src={image} alt={`${property.title} ${index + 2}`} key={image} />)}</div>
      <div className="details-layout">
        <section className="details-main">
          <div className="detail-facts"><span><BedDouble /> <b>{property.bedrooms || 0}</b> bedrooms</span><span><span className="bath-icon">◒</span> <b>{property.bathrooms || 0}</b> bathrooms</span><span><MoveUpRight /> <b>{new Intl.NumberFormat().format(property.area)}</b> {property.areaUnit || 'sq ft'}</span></div>
          <div className="detail-block"><span className="section-kicker">The home</span><h2>A little more about this place</h2><p className="description-copy">{property.description}</p></div>
          <div className="detail-block"><span className="section-kicker">The details</span><h2>Designed for real life.</h2><div className="detail-amenities"><span><Check /> {property.propertyType}</span><span><Check /> {property.furnishing}</span>{(property.amenities || []).map((amenity) => <span key={amenity}><Check /> {amenity}</span>)}</div></div>
          {property.agent && <div className="agent-card"><span className="agent-avatar">{property.agent.name?.slice(0, 1)}</span><div><small>Your local agent</small><b>{property.agent.name}</b><span>Here to help you find home</span></div>{property.agent.phone && <a href={`tel:${property.agent.phone}`} className="phone-link"><Phone size={17} /></a>}</div>}
        </section>
        <aside className="inquiry-card"><span className="section-kicker">Make a connection</span><h2>Curious about this home?</h2><p>Send a note to the local agent. They’ll be happy to help.</p>{notice && <div className="success-note">{notice}</div>}<form onSubmit={sendInquiry}><label>Your message<textarea required minLength={8} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Hi, I’d love to know more about this property…" /></label><button className="button button-dark full-button" disabled={sending}>{sending ? 'Sending…' : <>Send an inquiry <Send size={16} /></>}</button></form><small className="privacy-note">Your details are only shared with this property’s agent.</small></aside>
      </div>
      {similar.length > 0 && <section className="similar-section"><div className="section-topline"><div><div className="section-kicker">A few more to consider</div><h2>Similar <em>homes.</em></h2></div><Link to="/properties" className="text-link">Browse all <ArrowUpRight size={17} /></Link></div><div className="property-grid">{similar.map((item) => <PropertyCard key={item._id} property={item} />)}</div></section>}
    </main>
  );
}
