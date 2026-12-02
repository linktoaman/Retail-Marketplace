import { Link } from 'react-router';

import formatUsdCents from '../../catalog/money.js';
import { productPath } from '../../routes.js';
import ProductArt from './ProductArt.jsx';

export default function ProductCard({ product }) {
  const { id, brand, name, screen, specs, priceCents } = product;

  return (
    <article className="card product-card">
      <ProductArt product={product} decorative />
      <p className="product-brand">{brand}</p>
      <h3>{name}</h3>
      <p>{screen} screen · {specs.memoryGB} GB RAM</p>
      <p className="product-price">{formatUsdCents(priceCents)}</p>
      <Link className="button" to={productPath(id)} aria-label={`View details for ${name}`}>
        View details
      </Link>
    </article>
  );
}
