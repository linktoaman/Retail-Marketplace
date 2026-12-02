import { getProduct } from '../catalog/catalog.js';

const emptyCart = Object.freeze({});

export default function cartReducer(state = emptyCart, action) {
  const { type, productId, quantity } = action ?? {};
  const hasLine = typeof productId === 'string' && Object.hasOwn(state, productId);

  switch (type) {
    case 'add': {
      if (!getProduct(productId)) return state;

      const nextQuantity = hasLine ? state[productId] + 1 : 1;
      if (!Number.isSafeInteger(nextQuantity)) return state;

      return { ...state, [productId]: nextQuantity };
    }
    case 'update': {
      if (!hasLine || !getProduct(productId)) return state;
      if (!Number.isSafeInteger(quantity) || quantity <= 0) return state;
      if (quantity === state[productId]) return state;

      return { ...state, [productId]: quantity };
    }
    case 'remove': {
      if (!hasLine) return state;

      const nextState = { ...state };
      delete nextState[productId];
      return nextState;
    }
    case 'clear':
      return Object.keys(state).length === 0 ? state : emptyCart;
    default:
      return state;
  }
}
