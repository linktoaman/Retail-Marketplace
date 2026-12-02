import { useState } from 'react';
import { Route, Routes } from 'react-router';

import CartProvider, { useCart } from './cart/CartProvider.jsx';
import { defaultFilters } from './catalog/filters.js';
import StoreShell from './components/StoreShell.jsx';
import CartNotices from './components/cart/CartNotices.jsx';
import CartPage from './pages/CartPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import RouteRecoveryPage from './pages/RouteRecoveryPage.jsx';
import { routes } from './routes.js';

function AppRoutes() {
  const [filters, setFilters] = useState(defaultFilters);
  const { summary, addItem, restoreNotice, persistenceWarning } = useCart();
  const { unitCount } = summary;

  return (
    <StoreShell cartUnitCount={unitCount}>
      <CartNotices restoreNotice={restoreNotice} persistenceWarning={persistenceWarning} />
      <Routes>
        <Route
          path={routes.home}
          element={<CatalogPage filters={filters} onFiltersChange={setFilters} />}
        />
        <Route path={routes.product} element={<ProductPage onAdd={addItem} />} />
        <Route path={routes.cart} element={<CartPage />} />
        <Route path={routes.checkout} element={<CheckoutPage />} />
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
