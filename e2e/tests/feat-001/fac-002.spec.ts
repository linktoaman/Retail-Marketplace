import { expect, test } from '@playwright/test';
import { catalogSeed } from '../../support/catalog-seed';
import {
  catalogControls, expectCriteria, expectListings, listingCards, noCriteria,
  openWithCriteria, productCard, usd,
} from '../../support/catalog-ui';

const tags = { tag: ['@FEAT-001', '@FAC-002'] };
const seed = catalogSeed('FAC-002');
const intersection = seed.record('intersection-criteria');
const bands = seed.record('price-band-examples');
const reset = seed.record('chip-and-empty-reset');

test('Search, brand, and price narrow results together', tags, async ({ page }) => {
  const [nameOnly, combined, empty] = intersection.stages;
  const { search, brand, price } = catalogControls(page);

  await test.step('Given a shopper is browsing the six bundled laptops with no active criteria', async () => {
    await page.goto('/');
    await expectCriteria(page, noCriteria);
    await expectListings(page, seed.products(intersection.catalog));
  });
  await test.step('When the shopper searches for "14" with leading and trailing spaces', async () => {
    await search.fill(nameOnly.criteria.search);
  });
  await test.step('Then only "Meridian Studio 14", "Alder Go 14", and "Northline Arc 14" are listed', async () => {
    await expectListings(page, seed.products(intersection.catalog, nameOnly.expectedProductIds));
    const [highPriceMatch] = seed.products(intersection.catalog, ['northline-arc']);
    await expect(productCard(page, highPriceMatch).getByText(usd(highPriceMatch.priceCents), { exact: true })).toBeVisible();
  });
  await test.step('When the shopper also selects the "Alder" brand and "Under $700"', async () => {
    await brand.selectOption({ label: combined.criteria.brand });
    await price.selectOption({ label: 'Under $700' });
  });
  await test.step('Then only "Alder Go 14" is listed', async () => {
    await expectListings(page, seed.products(intersection.catalog, combined.expectedProductIds));
  });
  await test.step('When the shopper changes only the price range to "$1,000 and up"', async () => {
    await price.selectOption({ label: '$1,000 and up' });
  });
  await test.step('Then no laptops are listed even though some of the laptops matching the name are in that range', async () => {
    await expectCriteria(page, empty.criteria);
    await expectListings(page, seed.products(intersection.catalog, empty.expectedProductIds));
  });
});

for (const example of bands.examples) {
  test.describe(example.label, () => {
    test('Each boundary price belongs to exactly one displayed range', tags, async ({ page }) => {
      const products = seed.products(bands.catalog);
      const expectedPrices = seed.products(bands.catalog, example.expectedProductIds)
        .map((product) => usd(product.priceCents));

      await test.step('Given the catalog contains only the four synthetic boundary laptops priced at $699.99, $700.00, $999.99, and $1,000.00', async () => {
        await page.route((url) => url.pathname === '/src/catalog/products.json', (route) => route.fulfill({
          contentType: 'application/javascript',
          body: `export default ${JSON.stringify(products)};`,
        }));
        await page.goto('/');
        await expectListings(page, products);
        for (const product of products) {
          await expect(productCard(page, product).getByText(usd(product.priceCents), { exact: true })).toBeVisible();
        }
      });
      await test.step('And no name or brand criterion is active', async () => {
        await expectCriteria(page, noCriteria);
      });
      await test.step(`When the shopper selects the "${example.label}" price range`, async () => {
        await catalogControls(page).price.selectOption({ label: example.label });
      });
      await test.step(`Then the only listed laptop prices are ${expectedPrices.join(' and ')}`, async () => {
        await expect(listingCards(page)).toHaveCount(expectedPrices.length);
        const displayedPrices = listingCards(page).getByText(/^\$[\d,]+\.\d{2}$/);
        await expect(displayedPrices).toHaveCount(expectedPrices.length);
        for (const price of expectedPrices) {
          await expect(listingCards(page).getByText(price, { exact: true })).toBeVisible();
        }
      });
    });
  });
}

test('Removing one chip preserves the other criteria and clearing no results resets them', tags, async ({ page }) => {
  await test.step('Given the shopper has searched for "14" and selected "Alder" and "Under $700" in the bundled catalog', async () => {
    await openWithCriteria(page, reset.initial.criteria);
    await expectListings(page, seed.products(reset.catalog, reset.initial.expectedProductIds));
  });
  await test.step('When the shopper removes the search chip', async () => {
    const label = `Remove Search: ${reset.initial.criteria[reset.removedCriterion]} filter`;
    await page.getByRole('list', { name: 'Active filters' }).getByRole('button', { name: label, exact: true }).click();
  });
  await test.step('Then the search is empty and the brand and price criteria remain selected', async () => {
    await expectCriteria(page, reset.afterRemoval.criteria);
  });
  await test.step('And only "Alder Air 13" and "Alder Go 14" are listed', async () => {
    await expectListings(page, seed.products(reset.catalog, reset.afterRemoval.expectedProductIds));
  });
  await test.step('When the shopper changes the price range to "$1,000 and up"', async () => {
    await catalogControls(page).price.selectOption({ label: '$1,000 and up' });
  });
  await test.step('Then the catalog shows that no laptops match', async () => {
    await expect(page.getByRole('heading', { name: 'No laptops found', exact: true })).toBeVisible();
    await expectListings(page, seed.products(reset.catalog, reset.noResults.expectedProductIds));
  });
  await test.step('When the shopper clears search and filters from the no-results message', async () => {
    await page.getByRole('button', { name: 'Clear search and filters', exact: true }).click();
  });
  await test.step('Then all six laptops return with no active criteria', async () => {
    await expectCriteria(page, reset.afterReset.criteria);
    await expectListings(page, seed.products(reset.catalog, reset.afterReset.expectedProductIds));
  });
});
