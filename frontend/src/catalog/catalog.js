import records from './products.json';
import validateCatalog from './validateCatalog.js';

validateCatalog(records);

export const products = Object.freeze(records.map((product) => Object.freeze({
  ...product,
  specs: Object.freeze({ ...product.specs }),
})));

const productsById = new Map(products.map((product) => [product.id, product]));

export function getProduct(id) {
  return productsById.get(id);
}
