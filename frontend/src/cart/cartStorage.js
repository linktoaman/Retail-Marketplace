import { getProduct } from '../catalog/catalog.js';

export const CART_STORAGE_KEY = 'laptop-store-cart-v1';

function storageFailure(operation) {
  return { status: 'storage-error', operation };
}

function accessStorage() {
  try {
    return { storage: window.localStorage };
  } catch {
    return storageFailure('access');
  }
}

export function readCart() {
  const access = accessStorage();
  if (!access.storage) return access;

  let rawSnapshot;
  try {
    rawSnapshot = access.storage.getItem(CART_STORAGE_KEY);
  } catch {
    return storageFailure('get');
  }

  if (rawSnapshot === null) return { status: 'missing', quantities: {} };

  let snapshot;
  try {
    snapshot = JSON.parse(rawSnapshot);
  } catch {
    return { status: 'unreadable', quantities: {} };
  }

  if (snapshot === null || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    return { status: 'unreadable', quantities: {} };
  }

  const entries = Object.entries(snapshot);
  if (entries.some(([, quantity]) => !Number.isSafeInteger(quantity) || quantity <= 0)) {
    return { status: 'unreadable', quantities: {} };
  }

  const available = entries.filter(([productId]) => getProduct(productId));
  const status = available.length === entries.length ? 'restored' : 'unavailable-products';
  return { status, quantities: Object.fromEntries(available) };
}

export function saveCart(quantities) {
  const access = accessStorage();
  if (!access.storage) return access;

  if (Object.keys(quantities).length === 0) {
    try {
      access.storage.removeItem(CART_STORAGE_KEY);
    } catch {
      return storageFailure('remove');
    }
  } else {
    const snapshot = JSON.stringify(quantities);
    try {
      access.storage.setItem(CART_STORAGE_KEY, snapshot);
    } catch {
      return storageFailure('set');
    }
  }

  return { status: 'saved' };
}
