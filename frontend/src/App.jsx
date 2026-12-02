import { Link, Route, Routes } from 'react-router';

import StoreShell from './components/StoreShell.jsx';
import { routes } from './routes.js';

function ListingEntry() {
  return (
    <>
      <div className="page-intro">
        <h1>Browse laptops</h1>
        <p>Explore the Laptop Store prototype.</p>
      </div>
      <section className="card" aria-labelledby="catalog-heading">
        <h2 id="catalog-heading">Laptop catalog</h2>
        <p>No laptops are listed yet.</p>
      </section>
    </>
  );
}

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
  return (
    <StoreShell>
      <Routes>
        <Route path={routes.home} element={<ListingEntry />} />
        <Route path={routes.notFound} element={<NotFound />} />
      </Routes>
    </StoreShell>
  );
}
