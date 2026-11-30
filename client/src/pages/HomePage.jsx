import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CircleCheck, KeyRound, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import PropertyCard from '../components/PropertyCard';
import EmptyState from '../components/EmptyState';
import Reveal from '../components/Reveal';

const locations = [
  { name: 'DHA, Karachi', listings: 'Coastal living', image: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=800&q=80' },
  { name: 'Bahria Town', listings: 'Room to grow', image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80' },
  { name: 'Islamabad', listings: 'Capital calm', image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=800&q=80' },
];

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [error, setError] = useState('');
  const [purpose, setPurpose] = useState('Buy');
  const [place, setPlace] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/properties', { params: { limit: 3, sort: 'newest' } })
      .then(({ data }) => setFeatured(data.properties || []))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  const search = (event) => {
    event.preventDefault();
    const params = new URLSearchParams({ purpose });
    if (place.trim()) params.set('search', place.trim());
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <main>
      <section className="hero-section">
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line" /> A better way to find home</div>
          <h1>Find a place<br />that feels like <em>you.</em></h1>
          <p className="hero-copy">The right home changes everything. Explore thoughtfully selected properties across Pakistan, and find the one that feels right.</p>
          <div className="hero-proof"><span className="proof-avatars"><i>H</i><i>A</i><i>S</i></span><span><b>Local insight, real people.</b><small>Here to help you find your next chapter.</small></span></div>
        </div>
        <div className="hero-photo">
          <div className="hero-photo-overlay" />
          <div className="hero-photo-note"><span className="note-icon"><Sparkles size={16} /></span><span><b>Space to breathe</b><small>Curated homes. Personal guidance.</small></span></div>
          <div className="hero-photo-index">01 <span /> 04</div>
        </div>
        <form className="search-panel" onSubmit={search}>
          <div className="search-tabs">
            {['Buy', 'Rent'].map((option) => <button key={option} type="button" className={purpose === option ? 'selected' : ''} onClick={() => setPurpose(option)}>{option}</button>)}
          </div>
          <label className="search-field">
            <span>Where would you like to live?</span>
            <div><MapPin size={18} /><input value={place} onChange={(event) => setPlace(event.target.value)} placeholder="City, neighbourhood, or postcode" /></div>
          </label>
          <Link className="search-more" to="/properties">Explore all <ArrowDownRight size={17} /></Link>
          <button className="button button-dark search-submit" type="submit"><Search size={17} /> Find a home</button>
        </form>
        <div className="hero-side-label">KARACHI · LAHORE · ISLAMABAD</div>
      </section>

      <Reveal as="section" className="intro-section content-width">
        <div className="section-kicker">A little more personal</div>
        <div className="intro-grid">
          <h2>Home is more than<br />an <em>address.</em></h2>
          <div className="intro-copy"><p>We bring people and places together with local expertise, honest advice, and a little extra care at every step.</p><Link className="text-link" to="/properties">Explore homes <ArrowUpRight size={17} /></Link></div>
        </div>
        <div className="value-grid">
          <div className="value-card"><span><ShieldCheck size={19} /></span><b>Listings you can trust</b><p>Every property is reviewed before it reaches your search.</p></div>
          <div className="value-card"><span><KeyRound size={19} /></span><b>Guidance that gets you</b><p>Connect directly with people who know your neighbourhood.</p></div>
          <div className="value-card"><span><CircleCheck size={19} /></span><b>From browse to belonging</b><p>Keep your favourites and conversations in one simple place.</p></div>
          <div className="value-count"><strong>01<span>.</span></strong><p>A more considered<br />way to find home</p></div>
        </div>
      </Reveal>

      <Reveal as="section" className="featured-section">
        <div className="content-width">
          <div className="section-topline"><div><div className="section-kicker">Handpicked for you</div><h2>Places worth a <em>closer look.</em></h2></div><Link className="text-link" to="/properties">View all homes <ArrowUpRight size={17} /></Link></div>
          {error ? <div className="api-notice"><Building2 size={18} /><span>Listings will appear here once the EstateHub API is connected.</span></div> : featured.length ? <div className="property-grid">{featured.map((property) => <PropertyCard key={property._id} property={property} />)}</div> : <EmptyState title="New homes are on their way" message="Check back soon for fresh listings from our local agents." />}
        </div>
      </Reveal>

      <Reveal as="section" className="locations-section content-width">
        <div className="section-topline"><div><div className="section-kicker">Find your corner</div><h2>Rooted in <em>your city.</em></h2></div><Link className="text-link" to="/properties">Explore locations <ArrowUpRight size={17} /></Link></div>
        <div className="location-grid">
          {locations.map((location, index) => (
            <Link to={`/properties?search=${encodeURIComponent(location.name.split(',')[0])}`} key={location.name} className={`location-card location-${index + 1}`} style={{ backgroundImage: `linear-gradient(180deg, transparent 20%, rgba(12, 27, 24, .72)), url(${location.image})` }}>
              <span className="location-number">0{index + 1}</span><div><small>{location.listings}</small><h3>{location.name}</h3></div><span className="location-arrow"><ArrowUpRight size={20} /></span>
            </Link>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="bottom-cta content-width">
        <div><span className="section-kicker">For local property agents</span><h2>Good people are<br />looking for <em>you.</em></h2><p>Create an agent account to manage your listings. New properties are reviewed before they go live.</p></div>
        <div className="agent-cta-actions"><Link to="/register?role=agent" className="button button-light">Create agent account <ArrowRight size={17} /></Link><Link to="/login" className="agent-signin-link">Agent sign in <ArrowUpRight size={16} /></Link></div>
        <span className="cta-decoration"><Building2 size={170} strokeWidth={0.65} /></span>
      </Reveal>
    </main>
  );
}
