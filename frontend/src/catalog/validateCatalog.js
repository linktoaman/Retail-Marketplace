const PRODUCT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SCREEN_SIZE = /^[0-9]+(?:\.[0-9]+)?[″"]$/;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function requireText(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${field} must be a nonblank string`);
  }
}

function requirePositiveInteger(value, field) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new TypeError(`${field} must be a positive safe integer`);
  }
}

export default function validateCatalog(records) {
  if (!Array.isArray(records)) {
    throw new TypeError('Catalog must be an array of products');
  }

  const seenIds = new Set();

  records.forEach((product, index) => {
    if (!isRecord(product)) {
      throw new TypeError(`Catalog entry ${index} must be a product object`);
    }

    const { id, name, brand, description, priceCents, screen, specs } = product;
    if (typeof id !== 'string' || id.trim() !== id || !PRODUCT_ID.test(id)) {
      throw new TypeError(`Catalog entry ${index} must have a lowercase slug ID`);
    }
    if (seenIds.has(id)) {
      throw new TypeError(`Duplicate catalog ID: ${id}`);
    }
    seenIds.add(id);

    requireText(name, `${id}.name`);
    requireText(brand, `${id}.brand`);
    requireText(description, `${id}.description`);
    requireText(screen, `${id}.screen`);
    requirePositiveInteger(priceCents, `${id}.priceCents`);

    if (!isRecord(specs)) {
      throw new TypeError(`${id}.specs must be an object`);
    }
    const { processor, display, weight, memoryGB, storageGB } = specs;
    requireText(processor, `${id}.specs.processor`);
    requireText(display, `${id}.specs.display`);
    requireText(weight, `${id}.specs.weight`);
    requirePositiveInteger(memoryGB, `${id}.specs.memoryGB`);
    requirePositiveInteger(storageGB, `${id}.specs.storageGB`);

    const [displaySize] = display.trim().split(/\s+/);
    if (!SCREEN_SIZE.test(screen) || screen !== displaySize) {
      throw new TypeError(`${id}.screen must match the size at the start of specs.display`);
    }
  });
}
