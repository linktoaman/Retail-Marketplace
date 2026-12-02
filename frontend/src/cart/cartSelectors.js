import { getProduct } from '../catalog/catalog.js';

export default function cartSelectors(state) {
  const lines = [];
  let unitCount = 0n;
  let totalCents = 0n;

  for (const [productId, quantity] of Object.entries(state)) {
    const product = getProduct(productId);
    if (!product) continue;

    const exactQuantity = BigInt(quantity);
    const subtotalCents = BigInt(product.priceCents) * exactQuantity;

    lines.push({ product, quantity, subtotalCents });
    unitCount += exactQuantity;
    totalCents += subtotalCents;
  }

  return { lines, unitCount, totalCents, isEmpty: lines.length === 0 };
}
