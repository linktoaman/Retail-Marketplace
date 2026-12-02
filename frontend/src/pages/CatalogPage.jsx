import { useId, useRef } from 'react';

import { products } from '../catalog/catalog.js';
import { defaultFilters, filterProducts, priceBands } from '../catalog/filters.js';
import ProductCard from '../components/catalog/ProductCard.jsx';

const brands = [...new Set(products.map(({ brand }) => brand))].sort();

export default function CatalogPage({ filters, onFiltersChange }) {
  const { search, brand, priceBand } = filters;
  const fieldId = useId();
  const searchRef = useRef(null);
  const results = filterProducts(products, filters);
  const resultCount = results.length;
  const searchTerm = search.trim();
  const activeFilters = [
    { key: 'search', label: searchTerm && `Search: ${searchTerm}` },
    { key: 'brand', label: brand },
    { key: 'priceBand', label: priceBands.find(({ id }) => id === priceBand)?.label },
  ].filter(({ label }) => label);

  function updateFilter(key, value) {
    onFiltersChange((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    onFiltersChange(defaultFilters);
  }

  function resetEmptyResults() {
    clearFilters();
    searchRef.current.focus();
  }

  return (
    <>
      <header className="catalog-hero">
        <h1>Find the laptop that fits your day</h1>
        <p>Compare laptops for work, study, and everything in between.</p>
      </header>

      <section className="catalog" aria-labelledby="catalog-heading">
        <div className="catalog-heading">
          <h2 id="catalog-heading">Shop laptops</h2>
          <p role="status">{resultCount} {resultCount === 1 ? 'laptop' : 'laptops'} found</p>
        </div>

        <div className="catalog-layout">
          <section className="card catalog-filters" aria-labelledby={`${fieldId}-filters`}>
            <h3 id={`${fieldId}-filters`}>Filters</h3>
            <div className="field">
              <label htmlFor={`${fieldId}-search`}>Search by name</label>
              <input
                ref={searchRef}
                id={`${fieldId}-search`}
                type="search"
                value={search}
                onChange={(event) => updateFilter('search', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={`${fieldId}-brand`}>Brand</label>
              <select
                id={`${fieldId}-brand`}
                value={brand}
                onChange={(event) => updateFilter('brand', event.target.value)}
              >
                <option value="">All brands</option>
                {brands.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${fieldId}-price`}>Price range (USD)</label>
              <select
                id={`${fieldId}-price`}
                value={priceBand}
                onChange={(event) => updateFilter('priceBand', event.target.value)}
              >
                <option value="">Any price</option>
                {priceBands.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <button className="button" type="button" onClick={clearFilters}>Clear all</button>
          </section>

          <div className="catalog-results">
            {activeFilters.length > 0 && (
              <ul className="filter-chips" aria-label="Active filters">
                {activeFilters.map(({ key, label }) => (
                  <li key={key}>
                    <button
                      className="button filter-chip"
                      type="button"
                      aria-label={`Remove ${label} filter`}
                      onClick={() => {
                        updateFilter(key, '');
                        searchRef.current.focus();
                      }}
                    >
                      {label} <span aria-hidden="true">×</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {resultCount > 0 ? (
              <div className="catalog-products">
                {results.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <div className="card catalog-empty">
                <h3>No laptops found</h3>
                <p>Try a different name, brand, or price range.</p>
                <button className="button" type="button" onClick={resetEmptyResults}>
                  Clear search and filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
