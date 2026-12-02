const productBasePath = '/products';

export const routes = Object.freeze({
  home: '/',
  product: `${productBasePath}/:productId`,
  cart: '/cart',
  checkout: '/checkout',
  confirmation: '/confirmation',
  notFound: '*',
});

/**
 * Catalog product IDs must be nonempty strings other than `.` and `..`.
 * Pass the raw ID so it can be encoded as one URL path segment.
 */
export function productPath(productId) {
  if (typeof productId !== 'string' || productId === '' || productId === '.' || productId === '..') {
    throw new TypeError('Product ID must be a nonempty string other than "." or "..".');
  }

  return `${productBasePath}/${encodeURIComponent(productId)}`;
}
