import { useState } from 'react';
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

  return <ProductDetail key={product.id} product={product} onAdd={onAdd} />;
}

function ProductDetail({ product, onAdd }) {
  const [feedback, setFeedback] = useState(null);
  const { id, brand, name, description, priceCents, specs } = product;
  const { processor, memoryGB, storageGB, display, weight } = specs;
  const specRows = [
    ['Processor', processor],
    ['Memory', `${memoryGB} GB RAM`],
    ['Storage', storageGB === 1024 ? '1 TB SSD' : `${storageGB} GB SSD`],
    ['Display', display],
    ['Weight', weight],
  ];

  function handleAdd() {
    const quantity = onAdd(id);
    setFeedback(quantity === undefined
      ? { message: `The quantity limit for ${name} has been reached.` }
      : { quantity, message: `Added ${name} to your cart. Quantity in cart: ${quantity}.` });
  }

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
            onClick={handleAdd}
          >
            Add to cart
          </button>
          <div className="product-cart-feedback">
            <p role="status">{feedback?.message}</p>
            {feedback?.quantity && <Link to={routes.cart}>View cart</Link>}
          </div>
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
