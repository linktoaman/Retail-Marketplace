import { createContext, useCallback, useContext, useEffect, useReducer, useRef } from 'react';

import cartReducer from './cartReducer.js';
import cartSelectors from './cartSelectors.js';
import { readCart, saveCart } from './cartStorage.js';

const CartContext = createContext(null);
const persistenceMessage = 'Cart storage was not updated. An older cart may return when you revisit.';
const restoreMessages = {
  'unavailable-products': 'Unavailable products were removed from your saved cart.',
  unreadable: 'Your saved cart could not be read. You can start a new cart.',
};

const initialState = { quantities: {}, restoreNotice: null, persistenceWarning: null };

function reduceCartView(state, { type, quantities, status, persistenceStatus = status }) {
  return {
    quantities,
    restoreNotice: type === 'restore' ? (restoreMessages[status] ?? null) : state.restoreNotice,
    persistenceWarning: persistenceStatus === 'storage-error' ? persistenceMessage : null,
  };
}

export function useCart() {
  const cart = useContext(CartContext);
  if (cart === null) throw new Error('useCart must be used within a CartProvider.');
  return cart;
}

export default function CartProvider({ children }) {
  const [{ quantities, restoreNotice, persistenceWarning }, dispatch] = useReducer(
    reduceCartView,
    initialState,
  );
  const currentQuantities = useRef(null);

  const restore = useCallback(() => {
    if (currentQuantities.current !== null) return currentQuantities.current;

    const { status, quantities: restored = {} } = readCart();
    let persistenceStatus = status;
    if (status !== 'missing' && status !== 'storage-error'
      && (status !== 'restored' || Object.keys(restored).length === 0)) {
      persistenceStatus = saveCart(restored).status;
    }

    currentQuantities.current = restored;
    dispatch({ type: 'restore', quantities: restored, status, persistenceStatus });
    return restored;
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) restore();
    });
    return () => { active = false; };
  }, [restore]);

  function editCart(action, { onlyIfNonempty = false } = {}) {
    const { type, productId } = action;
    const previous = restore();
    const next = cartReducer(previous, action);
    if (type === 'clear' && onlyIfNonempty && next === previous) return false;
    if (next === previous && type !== 'clear') return;

    const { status } = saveCart(next);
    currentQuantities.current = next;
    dispatch({ type: 'edit', quantities: next, status });
    if (type === 'add' || type === 'update') return next[productId];
    if (type === 'clear') return true;
  }

  return (
    <CartContext.Provider value={{
      summary: cartSelectors(quantities),
      addItem: (productId) => editCart({ type: 'add', productId }),
      updateQuantity: (productId, quantity) => editCart({ type: 'update', productId, quantity }),
      removeItem: (productId) => editCart({ type: 'remove', productId }),
      clearCart: (options) => editCart({ type: 'clear' }, options),
      restoreNotice,
      persistenceWarning,
    }}>
      {children}
    </CartContext.Provider>
  );
}
