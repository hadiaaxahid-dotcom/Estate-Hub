import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BedDouble, Check, Heart, MapPin, MoveUpRight, Phone, Send } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api, { getErrorMessage } from '../services/api';
import PropertyCard from '../components/PropertyCard';

const price = (value, purpose) => `PKR ${new Intl.NumberFormat('en-PK').format(value || 0)}${purpose === 'Rent' ? ' / month' : ''}`;
const localDateValue = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const visitDateInput = useRef(null);
  const [property, setProperty] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [requestType, setRequestType] = useState('Visit');
  const [message, setMessage] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (property && visitDateInput.current) visitDateInput.current.min = localDateValue(new Date());
  }, [property, requestType]);

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    Promise.all([api.get(`/properties/${id}`), api.get('/properties', { params: { limit: 3, sort: 'newest' } })])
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
    setFormError('');
    if (!user) {
      navigate('/login', { state: { from: `/properties/${id}` } });
      return;
    }
    if (!['tenant', 'user'].includes(user.role)) {
      setFormError('Only tenant accounts can request property visits.');
      return;
    }

    const payload = { propertyId: id, type: requestType, message: message.trim() };
    if (requestType === 'Visit') {
      const requestedVisitAt = new Date(`${visitDate}T${visitTime}`);
      if (!visitDate || !visitTime || !Number.isFinite(requestedVisitAt.getTime()) || requestedVisitAt <= new Date()) {
        setFormError('Choose a future date and time for your visit.');
        return;
      }
      payload.requestedVisitAt = requestedVisitAt.toISOString();
    } else if (!payload.message) {
      setFormError('Write a message for the agent.');
      return;
    }

    setSending(true);
    try {
      await api.post('/inquiries', payload);
      setNotice(requestType === 'Visit'
        ? 'Your visit request has been sent. The agent will confirm or suggest another time.'
        : 'Your message is on its way. The agent will be in touch.');
      setMessage('');
      setVisitDate('');
      setVisitTime('');
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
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
        {(!user || ['tenant', 'user'].includes(user.role)) && <aside className="inquiry-card"><span className="section-kicker">Make a connection</span><h2>{requestType === 'Visit' ? 'Request a visit.' : 'Ask the agent.'}</h2><p>Choose a time that works for you. The assigned agent will confirm or reply.</p>{notice && <div className="success-note">{notice}</div>}{formError && <div className="error-banner">{formError}</div>}<form onSubmit={sendInquiry}><label>I’d like to<select value={requestType} onChange={(event) => setRequestType(event.target.value)}><option value="Visit">Request a property visit</option><option value="Message">Ask a question</option></select></label>{requestType === 'Visit' && <div className="visit-date-fields"><label>Preferred date<input ref={visitDateInput} type="date" required value={visitDate} onChange={(event) => setVisitDate(event.target.value)} /></label><label>Preferred time<input type="time" required value={visitTime} onChange={(event) => setVisitTime(event.target.value)} /></label></div>}<label>{requestType === 'Visit' ? 'Note for the agent (optional)' : 'Your message'}<textarea required={requestType === 'Message'} minLength={requestType === 'Message' ? 8 : undefined} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={requestType === 'Visit' ? 'Share anything the agent should know…' : 'Hi, I’d love to know more about this property…'} /></label><button className="button button-dark full-button" disabled={sending}>{sending ? 'Sending…' : requestType === 'Visit' ? <>Request this visit <Send size={16} /></> : <>Send a message <Send size={16} /></>}</button></form><small className="privacy-note">Your request is shared only with this property’s assigned agent.</small></aside>}
      </div>
      {similar.length > 0 && <section className="similar-section"><div className="section-topline"><div><div className="section-kicker">A few more to consider</div><h2>Similar <em>homes.</em></h2></div><Link to="/properties" className="text-link">Browse all <ArrowUpRight size={17} /></Link></div><div className="property-grid">{similar.map((item) => <PropertyCard key={item._id} property={item} />)}</div></section>}
    </main>
  );
}
