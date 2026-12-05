import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import PropertyForm from '../components/PropertyForm';
import { useAuth } from '../context/useAuth';

export default function PropertyEditorPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.get(`/properties/mine/${id}`)
      .then(({ data }) => setProperty(data))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [id]);

  const save = async (formData) => {
    setBusy(true);
    setError('');
    try {
      if (id) await api.put(`/properties/${id}`, formData);
      else await api.post('/properties', formData);
      navigate('/dashboard/properties', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  if (id && !property && !error) return <div className="screen-state"><span className="spinner" />Loading listing…</div>;
  return (
    <div className="editor-page">
      <Link to="/dashboard/properties" className="back-link"><ArrowLeft size={16} /> {user.role === 'admin' ? 'Back to all properties' : 'Back to your listings'}</Link>
      <div className="workspace-heading"><div><span className="section-kicker">{id ? 'Update your listing' : 'Share a place with possibility'}</span><h1>{id ? 'Edit your property.' : 'Add a property.'}</h1><p>{!id && user.role === 'admin' ? 'Your admin-created listing will be published immediately.' : !id && user.role === 'owner' ? 'EstateHub reviews your listing and assigns an agent before it goes public.' : 'Submit the property details for review before it goes public.'}</p></div></div>
      {error && <div className="error-banner">{error}</div>}
      <PropertyForm initialValue={property} onSubmit={save} busy={busy} />
    </div>
  );
}
