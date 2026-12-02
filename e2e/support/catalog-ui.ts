import { expect, type Locator, type Page } from '@playwright/test';
import type { Criteria, Product } from './catalog-seed';

export const noCriteria: Criteria = { search: '', brand: '', priceBand: '' };

export function usd(priceCents: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(priceCents / 100);
}

export function catalogControls(page: Page) {
  const filters = page.getByRole('region', { name: 'Filters', exact: true });
  return {
    filters,
    search: filters.getByRole('searchbox', { name: 'Search by name', exact: true }),
    brand: filters.getByRole('combobox', { name: 'Brand', exact: true }),
    price: filters.getByRole('combobox', { name: 'Price range (USD)', exact: true }),
    clear: filters.getByRole('button', { name: 'Clear all', exact: true }),
  };
}

export function listingCards(page: Page) {
  return page.getByRole('region', { name: 'Shop laptops', exact: true }).getByRole('article');
}

export function productCard(page: Page, product: Product) {
  return listingCards(page).filter({ has: page.getByRole('heading', { name: product.name, exact: true }) });
}

export function productLink(page: Page, product: Product) {
  return page.getByRole('link', { name: `View details for ${product.name}`, exact: true });
}

export async function expectCriteria(page: Page, criteria: Criteria) {
  const { search, brand, price } = catalogControls(page);
  await expect(search).toHaveValue(criteria.search);
  await expect(brand).toHaveValue(criteria.brand);
  await expect(price).toHaveValue(criteria.priceBand);
  if (!Object.values(criteria).some(Boolean)) {
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
  }
}

export async function openWithCriteria(page: Page, criteria: Criteria) {
  await page.goto('/');
  const { search, brand, price } = catalogControls(page);
  await search.fill(criteria.search);
  await brand.selectOption(criteria.brand);
  await price.selectOption(criteria.priceBand);
}

export async function expectListings(page: Page, products: Product[]) {
  await expect(listingCards(page)).toHaveCount(products.length);
  for (const product of products) await expect(productCard(page, product)).toBeVisible();
}

export function specifications(page: Page) {
  return page.getByRole('region', { name: 'Specifications', exact: true });
}

export async function expectDetails(page: Page, product: Product) {
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: product.name, level: 1, exact: true })).toBeVisible();
  await expect(main.getByText(product.brand, { exact: true })).toBeVisible();
  await expect(main.getByText(usd(product.priceCents), { exact: true })).toBeVisible();
  await expect(main.getByText(product.description, { exact: true })).toBeVisible();

  const { processor, memoryGB, storageGB, display, weight } = product.specs;
  const region = specifications(page);
  await expect(region.getByRole('term')).toHaveCount(5);
  await expect(region.getByRole('definition')).toHaveCount(5);
  for (const [label, value] of Object.entries({
    Processor: processor,
    Memory: `${memoryGB} GB RAM`,
    Storage: storageGB === 1024 ? '1 TB SSD' : `${storageGB} GB SSD`,
    Display: display,
    Weight: weight,
  })) {
    const term = region.getByRole('term').filter({ hasText: new RegExp(`^${label}$`) });
    await expect(term).toBeVisible();
    const definition = term.locator('..').getByRole('definition');
    await expect(definition).toBeVisible();
    await expect(definition).toHaveText(value);
  }
}

export async function expectUnclipped(locator: Locator) {
  await expect(locator).toBeVisible();
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeInViewport({ ratio: 0.99 });
  await expect.poll(() => locator.evaluate((element) => {
    const width = document.documentElement.clientWidth;
    const bounds = element.getBoundingClientRect();
    return document.documentElement.scrollWidth <= width
      && bounds.left >= 0 && bounds.right <= width
      && element.scrollWidth <= element.clientWidth + 1
      && element.scrollHeight <= element.clientHeight + 1;
  })).toBe(true);
}
