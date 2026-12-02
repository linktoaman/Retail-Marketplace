import { Link, useParams } from 'react-router';

import { getProduct } from '../catalog/catalog.js';
import formatUsdCents from '../catalog/money.js';
import ProductArt from '../components/catalog/ProductArt.jsx';
import { routes } from '../routes.js';

export default function ProductPage({ onAdd }) {
  const { productId } = useParams();
  const product = getProduct(productId);

  if (!product) {
    return (
      <div className="page-intro">
        <h1>Product not found</h1>
        <p>This laptop is not in the catalog.</p>
        <Link className="button" to={routes.home}>Browse laptops</Link>
      </div>
    );
  }

  const { brand, name, description, priceCents, specs } = product;
  const { processor, memoryGB, storageGB, display, weight } = specs;
  const specRows = [
    ['Processor', processor],
    ['Memory', `${memoryGB} GB RAM`],
    ['Storage', storageGB === 1024 ? '1 TB SSD' : `${storageGB} GB SSD`],
    ['Display', display],
    ['Weight', weight],
  ];

  return (
    <div className="product-page">
      <Link className="button" to={routes.home}>Back to laptops</Link>
      <div className="product-detail">
        <figure className="product-figure">
          <ProductArt product={product} />
          <figcaption>{name} · Product illustration</figcaption>
        </figure>
        <div className="product-info">
          <p className="product-brand">{brand}</p>
          <h1>{name}</h1>
          <p className="product-price">{formatUsdCents(priceCents)}</p>
          <p>{description}</p>
          <button
            className="button product-add"
            type="button"
            disabled={!onAdd}
            onClick={onAdd ? () => onAdd(productId) : undefined}
          >
            Add to cart
          </button>
          <section className="card product-specs" aria-labelledby="specifications-heading">
            <h2 id="specifications-heading">Specifications</h2>
            <dl>
              {specRows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
