import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';

import { defaultFilters } from './catalog/filters.js';
import StoreShell from './components/StoreShell.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import { routes } from './routes.js';

function NotFound() {
  return (
    <div className="page-intro">
      <h1>Page not found</h1>
      <p>This page is not available in the prototype.</p>
      <Link className="button" to={routes.home}>Back to laptops</Link>
    </div>
  );
}

export default function App() {
  const [filters, setFilters] = useState(defaultFilters);

  return (
    <StoreShell>
      <Routes>
        <Route
          path={routes.home}
          element={<CatalogPage filters={filters} onFiltersChange={setFilters} />}
        />
        <Route path={routes.product} element={<ProductPage />} />
        <Route path={routes.notFound} element={<NotFound />} />
      </Routes>
    </StoreShell>
  );
}
