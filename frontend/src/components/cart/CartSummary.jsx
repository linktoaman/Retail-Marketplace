import { useId } from 'react';
import { Link } from 'react-router';

import formatUsdCents from '../../catalog/money.js';
import { routes } from '../../routes.js';

export default function CartSummary({ summary, mode = 'cart' }) {
  const headingId = useId();
  const { lines, unitCount, totalCents, isEmpty } = summary;
  const isCheckout = mode === 'checkout';

  return (
    <section className="card cart-summary" aria-labelledby={headingId}>
      <h2 id={headingId}>{isCheckout ? 'Order summary' : 'Cart summary'}</h2>
      {isCheckout ? (
        <ul className="cart-summary-items">
          {lines.map(({ product, quantity, subtotalCents }) => (
            <li key={product.id}>
              <span>{product.name} · Quantity: {quantity}</span>
              <strong>{formatUsdCents(subtotalCents)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>{unitCount} {unitCount === 1n ? 'item' : 'items'}</p>
      )}
      <dl className="cart-total">
        <dt>Item total (USD)</dt>
        <dd>{formatUsdCents(totalCents)}</dd>
      </dl>
      <p>Item prices only. No tax or shipping calculated.</p>
      {!isCheckout && !isEmpty && (
        <Link className="button cart-checkout" to={routes.checkout}>Proceed to checkout</Link>
      )}
    </section>
  );
}
