import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';

import CartProvider, { useCart } from './cart/CartProvider.jsx';
import { defaultFilters } from './catalog/filters.js';
import StoreShell from './components/StoreShell.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import RouteRecoveryPage from './pages/RouteRecoveryPage.jsx';
import { routes } from './routes.js';

function AppRoutes() {
  const [filters, setFilters] = useState(defaultFilters);
  const { summary, restoreNotice, persistenceWarning } = useCart();
  const { unitCount, isEmpty } = summary;
  const cartUnitCount = unitCount <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(unitCount) : unitCount;

  return (
    <StoreShell cartUnitCount={cartUnitCount}>
      {restoreNotice && <p role="status">{restoreNotice}</p>}
      {persistenceWarning && <p role="alert">{persistenceWarning}</p>}
      <Routes>
        <Route
          path={routes.home}
          element={<CatalogPage filters={filters} onFiltersChange={setFilters} />}
        />
        <Route path={routes.product} element={<ProductPage />} />
        <Route path={routes.cart} element={(
          <div className="page-intro">
            <h1>Cart</h1>
            {isEmpty && <p>Your cart is empty.</p>}
            <Link className="button" to={routes.home}>Continue shopping</Link>
          </div>
        )} />
        <Route path={routes.checkout} element={(
          <div className="page-intro">
            <h1>Checkout</h1>
            <p>
              {isEmpty
                ? 'Checkout is not available with an empty cart.'
                : 'Checkout is not available yet.'}
            </p>
            <Link className="button" to={routes.cart}>Back to cart</Link>
          </div>
        )} />
        <Route path={routes.confirmation} element={(
          <div className="page-intro">
            <h1>Confirmation unavailable</h1>
            <p>There is no checkout confirmation to display.</p>
          </div>
        )} />
        <Route path={routes.notFound} element={<RouteRecoveryPage />} />
      </Routes>
    </StoreShell>
  );
}

export default function App() {
  return (
    <CartProvider>
      <AppRoutes />
    </CartProvider>
  );
}
