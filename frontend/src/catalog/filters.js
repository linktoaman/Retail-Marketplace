export const defaultFilters = Object.freeze({ search: '', brand: '', priceBand: '' });

export const priceBands = [
  { id: 'under-700', label: 'Under $700', min: 0, max: 70000 },
  { id: '700-to-999', label: '$700–$999.99', min: 70000, max: 100000 },
  { id: '1000-and-up', label: '$1,000 and up', min: 100000, max: Infinity },
];

export function filterProducts(products, { search, brand, priceBand }) {
  const query = search.trim().toLowerCase();
  const band = priceBands.find(({ id }) => id === priceBand);

  return products.filter(({ name, brand: productBrand, priceCents }) => (
    name.toLowerCase().includes(query)
    && (!brand || productBrand === brand)
    && (!band || (priceCents >= band.min && priceCents < band.max))
  ));
}
