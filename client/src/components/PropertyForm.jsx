import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

const emptyForm = {
  title: '', description: '', price: '', purpose: 'Buy', propertyType: 'House',
  city: 'Karachi', location: '', address: '', bedrooms: '2', bathrooms: '1',
  area: '', areaUnit: 'sq ft', furnishing: 'Unfurnished', amenities: '',
};

export default function PropertyForm({ initialValue, onSubmit, busy }) {
  const [values, setValues] = useState({ ...emptyForm, ...initialValue, amenities: initialValue?.amenities?.join(', ') || '' });
  const [files, setFiles] = useState([]);
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, value));
    files.forEach((file) => body.append('images', file));
    onSubmit(body);
  };

  return (
    <form className="property-form" onSubmit={submit}>
      <div className="form-section-title"><span>01</span><div><b>Tell us about the place</b><small>Give your listing a name people will remember.</small></div></div>
      <div className="form-grid">
        <label className="form-span-2">Listing title<input required maxLength={160} value={values.title} onChange={(event) => set('title', event.target.value)} placeholder="e.g. Sunlit apartment in Clifton" /></label>
        <label className="form-span-2">Description<textarea required minLength={20} rows={5} value={values.description} onChange={(event) => set('description', event.target.value)} placeholder="Share what makes this place special…" /></label>
        <label>Purpose<select value={values.purpose} onChange={(event) => set('purpose', event.target.value)}><option>Buy</option><option>Rent</option></select></label>
        <label>Property type<select value={values.propertyType} onChange={(event) => set('propertyType', event.target.value)}><option>House</option><option>Apartment</option><option>Plot</option><option>Commercial</option></select></label>
        <label>Price (PKR)<input required type="number" min="1" value={values.price} onChange={(event) => set('price', event.target.value)} placeholder="0" /></label>
        <label>Area<input required type="number" min="1" value={values.area} onChange={(event) => set('area', event.target.value)} placeholder="e.g. 1200" /></label>
        <label>Area unit<select value={values.areaUnit} onChange={(event) => set('areaUnit', event.target.value)}><option>sq ft</option><option>sq yd</option><option>Marla</option><option>Kanal</option></select></label>
        <label>Furnishing<select value={values.furnishing} onChange={(event) => set('furnishing', event.target.value)}><option>Unfurnished</option><option>Furnished</option></select></label>
        <label>Bedrooms<input type="number" min="0" value={values.bedrooms} onChange={(event) => set('bedrooms', event.target.value)} /></label>
        <label>Bathrooms<input type="number" min="0" value={values.bathrooms} onChange={(event) => set('bathrooms', event.target.value)} /></label>
      </div>
      <div className="form-section-title form-section-spaced"><span>02</span><div><b>Where it’s found</b><small>Help people discover your neighbourhood.</small></div></div>
      <div className="form-grid">
        <label>City<select value={values.city} onChange={(event) => set('city', event.target.value)}><option>Karachi</option><option>Lahore</option><option>Islamabad</option><option>Other</option></select></label>
        <label>Neighbourhood<input required value={values.location} onChange={(event) => set('location', event.target.value)} placeholder="DHA Phase 6" /></label>
        <label className="form-span-2">Full address<input required value={values.address} onChange={(event) => set('address', event.target.value)} placeholder="Street, block, neighbourhood" /></label>
        <label className="form-span-2">Amenities <span className="optional">(comma separated)</span><input value={values.amenities} onChange={(event) => set('amenities', event.target.value)} placeholder="Parking, garden, security" /></label>
      </div>
      <div className="form-section-title form-section-spaced"><span>03</span><div><b>Show them around</b><small>Add up to 10 bright, clear property photos.</small></div></div>
      <label className="upload-zone"><ImagePlus size={23} /><b>Add property photos</b><span>JPEG, PNG or WebP · up to 5 MB each</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setFiles(Array.from(event.target.files || []).slice(0, 10))} /></label>
      {!!files.length && <div className="selected-files">{files.map((file, index) => <span key={`${file.name}-${index}`}>{file.name}<button type="button" onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}><X size={14} /></button></span>)}</div>}
      <button className="button button-dark property-submit" disabled={busy}>{busy ? 'Saving your listing…' : 'Submit for review'}</button>
      <p className="form-footnote">New listings are reviewed by the EstateHub team before they appear publicly.</p>
    </form>
  );
}
