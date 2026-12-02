import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { useCart } from '../cart/CartProvider.jsx';
import formatUsdCents from '../catalog/money.js';
import CartSummary from '../components/cart/CartSummary.jsx';
import ProductArt from '../components/catalog/ProductArt.jsx';
import { productPath, routes } from '../routes.js';

function CartLine({ line, onQuantityChange, onRemove }) {
  const { product, quantity, subtotalCents } = line;
  const { id, brand, name, priceCents } = product;
  const decreaseRef = useRef(null);
  const increaseRef = useRef(null);

  function adjustQuantity(button, nextQuantity, limit, alternateButton) {
    const shouldMoveFocus = nextQuantity === limit && button === button.ownerDocument.activeElement;
    if (onQuantityChange(product, nextQuantity) && shouldMoveFocus) {
      alternateButton?.focus();
    }
  }

  return (
    <li className="card cart-line">
      <ProductArt product={product} decorative />
      <div className="cart-line-info">
        <p className="product-brand">{brand}</p>
        <h2><Link to={productPath(id)}>{name}</Link></h2>
        <p>{formatUsdCents(priceCents)} each</p>
        <div className="cart-quantity" role="group" aria-label={`Quantity for ${name}`}>
          <button
            className="button"
            type="button"
            aria-label={`Decrease quantity for ${name}`}
            ref={decreaseRef}
            disabled={quantity === 1}
            onClick={(event) => adjustQuantity(
              event.currentTarget, quantity - 1, 1, increaseRef.current,
            )}
          >
            −
          </button>
          <span>Quantity: {quantity}</span>
          <button
            className="button"
            type="button"
            aria-label={`Increase quantity for ${name}`}
            ref={increaseRef}
            disabled={quantity === Number.MAX_SAFE_INTEGER}
            onClick={(event) => adjustQuantity(
              event.currentTarget, quantity + 1, Number.MAX_SAFE_INTEGER, decreaseRef.current,
            )}
          >
            +
          </button>
        </div>
        <div className="cart-line-footer">
          <button
            className="button cart-remove"
            type="button"
            aria-label={`Remove ${name}`}
            onClick={(event) => onRemove(line, event.currentTarget)}
          >
            Remove
          </button>
          <p>Subtotal: <strong>{formatUsdCents(subtotalCents)}</strong></p>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { summary, updateQuantity, removeItem } = useCart();
  const { lines, isEmpty } = summary;
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [status, setStatus] = useState('');
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const removeTrigger = useRef(null);
  const nextFocusIndex = useRef(null);
  const listRef = useRef(null);
  const browseRef = useRef(null);
  const headingId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    if (pendingRemoval) {
      const dialog = dialogRef.current;
      dialog.showModal();
      cancelRef.current.focus();

      return () => {
        if (dialog.open) {
          dialog.close();
        }
      };
    }
    return undefined;
  }, [pendingRemoval]);

  useLayoutEffect(() => {
    if (nextFocusIndex.current === null) {
      return;
    }

    const buttons = listRef.current?.querySelectorAll('.cart-remove');
    const focusTarget = isEmpty
      ? browseRef.current
      : buttons[Math.min(nextFocusIndex.current, lines.length - 1)];
    nextFocusIndex.current = null;
    focusTarget?.focus();
  }, [isEmpty, lines.length]);

  function changeQuantity(product, quantity) {
    if (updateQuantity(product.id, quantity) === undefined) return false;

    setStatus(`${product.name} quantity updated to ${quantity}.`);
    return true;
  }

  function requestRemoval(line, trigger) {
    removeTrigger.current = trigger;
    setPendingRemoval(line);
  }

  function closeRemoval() {
    dialogRef.current.close();
    setPendingRemoval(null);
  }

  function cancelRemoval(event) {
    event.preventDefault();
    closeRemoval();
    removeTrigger.current?.focus();
    removeTrigger.current = null;
  }

  function confirmRemoval() {
    const { product } = pendingRemoval;
    nextFocusIndex.current = lines.findIndex((line) => line.product.id === product.id);
    removeTrigger.current = null;
    closeRemoval();
    removeItem(product.id);
    setStatus(`Removed ${product.name} from your cart.`);
  }

  return (
    <>
      <div className="page-intro">
        <h1>Cart</h1>
        <p>Review your laptops and adjust quantities before checkout.</p>
        <Link className="button" to={routes.home}>Continue shopping</Link>
      </div>
      <p className="cart-status" role="status">{status}</p>
      {isEmpty ? (
        <section className="card cart-empty">
          <h2>Your cart is empty</h2>
          <Link className="button" ref={browseRef} to={routes.home}>Browse laptops</Link>
        </section>
      ) : (
        <div className="cart-layout">
          <ul className="cart-lines" ref={listRef} aria-label="Cart items">
            {lines.map((line) => (
              <CartLine
                key={line.product.id}
                line={line}
                onQuantityChange={changeQuantity}
                onRemove={requestRemoval}
              />
            ))}
          </ul>
          <CartSummary summary={summary} />
        </div>
      )}
      <dialog
        className="cart-dialog"
        ref={dialogRef}
        aria-labelledby={headingId}
        aria-describedby={descriptionId}
        onCancel={cancelRemoval}
      >
        {pendingRemoval && (
          <div className="cart-dialog-content">
            <h2 id={headingId}>Remove {pendingRemoval.product.name}?</h2>
            <p id={descriptionId}>
              This removes the entire line ({pendingRemoval.quantity} in your cart).
            </p>
            <div className="cart-dialog-actions">
              <button className="button" type="button" ref={cancelRef} onClick={cancelRemoval}>
                Cancel
              </button>
              <button className="button" type="button" onClick={confirmRemoval}>Remove item</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
