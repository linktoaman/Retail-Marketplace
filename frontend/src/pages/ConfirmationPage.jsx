import { Link, useNavigationType, useOutletContext } from 'react-router';

import { routes } from '../routes.js';

export default function ConfirmationPage() {
  const { completed } = useOutletContext();
  const navigationType = useNavigationType();

  if (!completed || navigationType !== 'REPLACE') {
    return (
      <section className="page-intro">
        <h1>Confirmation unavailable</h1>
        <p>There is no checkout confirmation to display.</p>
        <Link className="button" to={routes.home}>Browse laptops</Link>
      </section>
    );
  }

  return (
    <section className="page-intro">
      <p>Mock confirmation</p>
      <h1>Mock checkout complete</h1>
      <p>No real order was placed and no payment was taken. Your cart is now empty.</p>
      <Link className="button" to={routes.home}>Return to shopping</Link>
    </section>
  );
}
