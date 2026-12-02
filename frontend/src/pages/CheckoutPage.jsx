import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router';

import { useCart } from '../cart/CartProvider.jsx';
import { validateCheckout } from '../checkout/validateCheckout.js';
import CartSummary from '../components/cart/CartSummary.jsx';
import { routes } from '../routes.js';

const fields = [
  { name: 'name', label: 'Name' },
  { name: 'email', label: 'Email', inputMode: 'email' },
  { name: 'street', label: 'Street address', fullWidth: true },
  { name: 'city', label: 'City' },
  { name: 'country', label: 'Country' },
];
const initialValues = Object.fromEntries(fields.map(({ name }) => [name, '']));

function CheckoutForm({ clearCart, onComplete }) {
  const formId = useId();
  const formRef = useRef(null);
  const shouldFocusError = useRef(false);
  const completed = useRef(false);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const hasErrors = fields.some(({ name }) => Boolean(errors[name]));

  useLayoutEffect(() => {
    if (shouldFocusError.current) {
      shouldFocusError.current = false;
      formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
    }
  }, [errors]);

  function editField(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }));
    if (errors[name]) {
      const { [name]: error } = validateCheckout({ [name]: value });
      setErrors((previous) => ({ ...previous, [name]: error }));
    }
  }

  function submit(event) {
    event.preventDefault();
    if (completed.current) return;

    const nextErrors = validateCheckout(values);
    if (Object.keys(nextErrors).length > 0) {
      shouldFocusError.current = true;
      setErrors(nextErrors);
      return;
    }

    if (!clearCart({ onlyIfNonempty: true })) return;

    completed.current = true;
    setValues(initialValues);
    setErrors({});
    onComplete();
  }

  return (
    <form
      ref={formRef}
      className="card checkout-form"
      aria-labelledby={`${formId}-heading`}
      aria-describedby={`${formId}-notice ${formId}-required`}
      autoComplete="off"
      noValidate
      onSubmit={submit}
    >
      <h2 id={`${formId}-heading`}>Fictitious contact and address</h2>
      <p className="checkout-notice" id={`${formId}-notice`}>
        This is a simulation. Use fictitious details only. Your entries are not saved or sent,
        and no payment is taken.
      </p>
      <p id={`${formId}-required`}>All fields are required.</p>
      {hasErrors && (
        <p className="checkout-error" role="alert">Correct the marked fields before continuing.</p>
      )}
      <div className="checkout-fields">
        {fields.map(({ name, label, inputMode, fullWidth }) => {
          const fieldId = `${formId}-${name}`;
          const error = errors[name];
          return (
            <div className={fullWidth ? 'field checkout-field-wide' : 'field'} key={name}>
              <label htmlFor={fieldId}>{label}</label>
              <input
                id={fieldId}
                type="text"
                inputMode={inputMode}
                required
                value={values[name]}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${fieldId}-error` : undefined}
                onChange={(event) => editField(name, event.target.value)}
              />
              {error && <p className="checkout-error" id={`${fieldId}-error`}>{error}</p>}
            </div>
          );
        })}
      </div>
      <button className="button cart-checkout" type="submit">Complete mock checkout</button>
    </form>
  );
}

export default function CheckoutPage() {
  const { summary, clearCart } = useCart();
  const { onComplete } = useOutletContext();

  return (
    <>
      <div className="page-intro">
        <Link className="button" to={routes.cart}>Back to cart</Link>
        <p>Simulated purchase</p>
        <h1>Checkout</h1>
      </div>
      {summary.isEmpty ? (
        <section className="card cart-empty">
          <h2>Add items before checking out</h2>
          <p>Your cart is empty. Add a laptop to your cart to try the simulated checkout.</p>
          <Link className="button" to={routes.home}>Browse laptops</Link>
        </section>
      ) : (
        <div className="checkout-layout">
          <CheckoutForm clearCart={clearCart} onComplete={onComplete} />
          <CartSummary summary={summary} mode="checkout" />
        </div>
      )}
    </>
  );
}
