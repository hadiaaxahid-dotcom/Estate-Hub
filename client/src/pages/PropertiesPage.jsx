import { useEffect, useMemo, useState } from 'react';
import { ArrowDownUp, Bookmark, Copy, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import PropertyCard from '../components/PropertyCard';
import EmptyState from '../components/EmptyState';

const initialFilters = { search: '', purpose: '', propertyType: '', city: '', minPrice: '', maxPrice: '', bedrooms: '', furnishing: '', sort: 'newest' };
const filterKeys = Object.keys(initialFilters);

function filtersFromParams(params) {
  return filterKeys.reduce((filters, key) => {
    filters[key] = params.get(key) || initialFilters[key];
    return filters;
  }, {});
}

function paramsFromFilters(filters) {
  const params = new URLSearchParams();
  filterKeys.forEach((key) => {
    if (filters[key] && filters[key] !== initialFilters[key]) params.set(key, filters[key]);
  });
  return params;
}

function describeSearch(filters, index) {
  const place = filters.city || filters.search;
  const details = [filters.purpose, filters.propertyType, place && `in ${place}`].filter(Boolean);
  return details.length ? details.join(' · ') : `My search ${index + 1}`;
}

function getSavedSearchState() {
  try {
    const saved = JSON.parse(localStorage.getItem('estatehub-saved-searches') || '[]');
    if (!Array.isArray(saved) || saved.some((item) => !item || typeof item.id !== 'string' || typeof item.name !== 'string' || !item.filters || typeof item.filters !== 'object')) {
      throw new Error('Saved searches have an invalid format.');
    }
    return { items: saved, error: '' };
  } catch (storageError) {
    return { items: [], error: `Could not load saved searches: ${storageError.message}` };
  }
}

export default function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const filters = useMemo(() => filtersFromParams(new URLSearchParams(queryString)), [queryString]);
  const requestedPage = Number(searchParams.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loadedQuery, setLoadedQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savedSearchState, setSavedSearchState] = useState(getSavedSearchState);
  const savedSearches = savedSearchState.items;
  const [mobileFilters, setMobileFilters] = useState(false);
  const requestKey = `${JSON.stringify(filters)}:${page}`;
  const loading = loadedQuery !== requestKey;

  useEffect(() => {
    let active = true;
    api.get('/properties', { params: { ...filters, page, limit: 9 } })
      .then(({ data }) => {
        if (!active) return;
        setProperties(data.properties || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoadedQuery(requestKey); });
    return () => { active = false; };
  }, [filters, page, requestKey]);

  const update = (key, value) => {
    setError('');
    setNotice('');
    const nextFilters = { ...filters, [key]: value };
    setSearchParams(paramsFromFilters(nextFilters), { replace: true });
  };
  const clear = () => {
    setError('');
    setNotice('');
    setSearchParams({});
  };
  const submitSearch = (event) => {
    event.preventDefault();
    setError('');
    setSearchParams(paramsFromFilters(filters), { replace: true });
  };
  const saveSearch = () => {
    setError('');
    setNotice('');
    const saved = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: describeSearch(filters, savedSearches.length),
      filters: { ...filters }
    };
    const nextSavedSearches = [saved, ...savedSearches];
    try {
      localStorage.setItem('estatehub-saved-searches', JSON.stringify(nextSavedSearches));
      setSavedSearchState({ items: nextSavedSearches, error: '' });
      setNotice('Search saved on this device.');
    } catch (storageError) {
      setError(`Could not save this search: ${storageError.message}`);
    }
  };
  const loadSavedSearch = (event) => {
    const saved = savedSearches.find((item) => item.id === event.target.value);
    if (!saved) return;
    const nextFilters = filterKeys.reduce((next, key) => {
      next[key] = typeof saved.filters[key] === 'string' ? saved.filters[key] : initialFilters[key];
      return next;
    }, {});
    setSearchParams(paramsFromFilters(nextFilters));
    setNotice('Saved search loaded.');
    setError('');
  };
  const copySearchLink = async () => {
    setError('');
    setNotice('');
    const url = `${window.location.origin}${window.location.pathname}${queryString ? `?${queryString}` : ''}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Search link copied. Share it with anyone.');
    } catch (copyError) {
      setError(`Could not copy the search link: ${copyError.message}`);
    }
  };

  const filterPanel = (
    <div className="filter-stack">
      <div className="filter-heading"><span>Refine your search</span><button onClick={clear}>Clear all</button></div>
      <label className="filter-label">Purpose<select value={filters.purpose} onChange={(event) => update('purpose', event.target.value)}><option value="">Buy or rent</option><option>Buy</option><option>Rent</option></select></label>
      <label className="filter-label">Property type<select value={filters.propertyType} onChange={(event) => update('propertyType', event.target.value)}><option value="">All property types</option><option>House</option><option>Apartment</option><option>Plot</option><option>Commercial</option></select></label>
      <label className="filter-label">City<select value={filters.city} onChange={(event) => update('city', event.target.value)}><option value="">All cities</option><option>Karachi</option><option>Lahore</option><option>Islamabad</option><option>Other</option></select></label>
      <div className="filter-label">Price range <div className="range-fields"><input type="number" min="0" placeholder="Min PKR" value={filters.minPrice} onChange={(event) => update('minPrice', event.target.value)} /><input type="number" min="0" placeholder="Max PKR" value={filters.maxPrice} onChange={(event) => update('maxPrice', event.target.value)} /></div></div>
      <label className="filter-label">Bedrooms<select value={filters.bedrooms} onChange={(event) => update('bedrooms', event.target.value)}><option value="">Any bedrooms</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}{n === 5 ? '+' : ''}</option>)}</select></label>
      <label className="filter-label">Furnishing<select value={filters.furnishing} onChange={(event) => update('furnishing', event.target.value)}><option value="">Any</option><option>Furnished</option><option>Unfurnished</option></select></label>
    </div>
  );

  return (
    <main className="listing-page content-width">
      <div className="listing-heading"><div className="section-kicker">A place for your next chapter</div><h1>Find your <em>place.</em></h1><p>Explore homes from people who know their neighbourhood.</p></div>
      <form className="listing-search" onSubmit={submitSearch}>
        <input aria-label="Search listings" placeholder="Try “Clifton, Karachi” or a property name" value={filters.search} onChange={(event) => update('search', event.target.value)} />
        <button className="button button-dark" type="submit">Search homes</button>
      </form>
      <div className="listing-toolbar"><span>{pagination.total} homes to explore</span><div className="listing-actions"><label className="saved-search-select"><Bookmark size={14} /><select aria-label="Load a saved search" value="" onChange={loadSavedSearch} disabled={!savedSearches.length}><option value="">Saved searches ({savedSearches.length})</option>{savedSearches.map((saved) => <option key={saved.id} value={saved.id}>{saved.name}</option>)}</select></label><button className="listing-utility-button" type="button" onClick={saveSearch}><Bookmark size={14} /> Save search</button><button className="listing-utility-button share-search-button" type="button" onClick={copySearchLink}><Copy size={14} /> Copy link</button><button className="filter-mobile-toggle" type="button" onClick={() => setMobileFilters(true)}><SlidersHorizontal size={16} /> Filters</button><label className="sort-select"><ArrowDownUp size={15} /><select aria-label="Sort homes" value={filters.sort} onChange={(event) => update('sort', event.target.value)}><option value="newest">Newest first</option><option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option></select></label></div></div>
      <div className="listing-layout">
        <aside className="filter-sidebar">{filterPanel}</aside>
        <section className="listing-results">
          {(error || savedSearchState.error) && <div className="error-banner">{error || savedSearchState.error}</div>}
          {notice && <div className="success-banner">{notice}</div>}
          {loading ? <div className="loading-grid">{[1, 2, 3, 4, 5, 6].map((n) => <div className="skeleton-card" key={n} />)}</div>
            : properties.length ? <div className="property-grid">{properties.map((property) => <PropertyCard key={property._id} property={property} />)}</div>
              : <EmptyState title="No homes found just yet" message="Try a different city or clear a few filters to see more places." />}
          {pagination.pages > 1 && <div className="pagination"><button disabled={page <= 1} onClick={() => { setError(''); const params = paramsFromFilters(filters); params.set('page', String(page - 1)); setSearchParams(params); }}>Previous</button><span>Page {page} of {pagination.pages}</span><button disabled={page >= pagination.pages} onClick={() => { setError(''); const params = paramsFromFilters(filters); params.set('page', String(page + 1)); setSearchParams(params); }}>Next</button></div>}
        </section>
      </div>
      {mobileFilters && <div className="mobile-filter-backdrop" onClick={() => setMobileFilters(false)}><div className="mobile-filter-sheet" onClick={(event) => event.stopPropagation()}><button className="sheet-close" onClick={() => setMobileFilters(false)}><X size={20} /></button>{filterPanel}<button className="button button-dark full-button" onClick={() => setMobileFilters(false)}>Show homes</button></div></div>}
    </main>
  );
}
