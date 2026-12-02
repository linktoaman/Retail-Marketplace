import { expect, test, type Locator } from '@playwright/test';
import { catalogSeed } from '../../support/catalog-seed';
import {
  catalogControls, expectCriteria, expectListings, expectUnclipped, productCard, productLink, specifications,
} from '../../support/catalog-ui';

const tags = { tag: ['@FEAT-001', '@FAC-004'] };
const seed = catalogSeed('FAC-004');
const browsing = seed.record('responsive-browsing');

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const bounds = await locator.boundingBox();
  if (!bounds) throw new Error(`No visible bounds for ${locator}`);
  return bounds;
}

for (const example of [
  { viewport: 'viewport-desktop', listingLayout: 'filters beside a multi-column grid of cards', detailLayout: 'side by side' },
  { viewport: 'viewport-mobile', listingLayout: 'filters above a single column of cards', detailLayout: 'vertically' },
] as const) {
  const viewport = seed.record(example.viewport);

  test.describe(viewport.name, () => {
    test('The catalog and details fit the shopper\'s screen', tags, async ({ page }) => {
      const products = seed.products(browsing.catalog);
      const [detail] = seed.products(browsing.catalog, [browsing.detailProductId]);
      const { filters, search, brand, price, clear } = catalogControls(page);
      const title = page.getByRole('heading', { name: detail.name, level: 1, exact: true });
      const illustration = page.getByRole('img', { name: `Illustration of ${detail.name}`, exact: true });

      await test.step(`Given the shopper opens the unfiltered bundled catalog on a ${viewport.name}`, async () => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto('/');
        await expectCriteria(page, browsing.initialCriteria);
        await expectListings(page, products);
      });
      await test.step(`Then the filters and cards are arranged with ${example.listingLayout}`, async () => {
        const filterBox = await box(filters);
        const cards = await Promise.all(products.map((product) => box(productCard(page, product))));
        const firstRowY = Math.min(...cards.map(({ y }) => y));
        const firstRow = cards.filter(({ y }) => Math.abs(y - firstRowY) <= 1);

        if (viewport.cardColumns > 1) {
          expect(firstRow.length).toBeGreaterThan(1);
          const across = firstRow.sort((left, right) => left.x - right.x);
          for (const [index, card] of across.entries()) {
            const leftNeighbor = across[index - 1];
            expect(card.x).toBeGreaterThanOrEqual(leftNeighbor ? leftNeighbor.x + leftNeighbor.width : filterBox.x + filterBox.width);
          }
          expect(firstRowY).toBeLessThan(filterBox.y + filterBox.height);
          expect(firstRowY + Math.min(...firstRow.map(({ height }) => height))).toBeGreaterThan(filterBox.y);
        } else {
          expect(firstRowY).toBeGreaterThanOrEqual(filterBox.y + filterBox.height);
          const down = cards.sort((above, below) => above.y - below.y);
          for (const [index, card] of down.entries()) {
            const previous = down[index - 1];
            expect(Math.abs(card.x - down[0].x)).toBeLessThanOrEqual(1);
            if (previous) expect(card.y).toBeGreaterThanOrEqual(previous.y + previous.height);
          }
        }
      });
      await test.step('And the search, brand, price, clear, and product links are reachable without clipping or page-level horizontal scrolling', async () => {
        for (const control of [search, brand, price, clear, ...products.map((product) => productLink(page, product))]) {
          await expectUnclipped(control);
          await control.click({ trial: true });
        }
      });
      await test.step('When the shopper narrows the list to the "Northline" brand and opens "Northline Pro 16"', async () => {
        await brand.selectOption({ label: browsing.criteria.brand });
        await expectListings(page, seed.products(browsing.catalog, browsing.expectedProductIds));
        await productLink(page, detail).click();
      });
      await test.step(`Then the illustration and product information are arranged ${example.detailLayout}`, async () => {
        const image = await box(illustration);
        const information = await box(title);
        if (example.detailLayout === 'side by side') {
          const disjoint = image.x + image.width <= information.x || information.x + information.width <= image.x;
          expect(disjoint).toBe(true);
          expect(information.y).toBeLessThan(image.y + image.height);
          expect(information.y + information.height).toBeGreaterThan(image.y);
        } else {
          expect(information.y).toBeGreaterThanOrEqual(image.y + image.height);
          expect(information.x).toBeLessThan(image.x + image.width);
          expect(information.x + information.width).toBeGreaterThan(image.x);
        }
      });
      await test.step('And the description, specifications, return link, and "Add to cart" fit without clipping or page-level horizontal scrolling', async () => {
        const specs = specifications(page);
        await expect(specs.getByRole('term')).not.toHaveCount(0);
        await expect(specs.getByRole('definition')).not.toHaveCount(0);
        for (const element of [
          page.getByText(detail.description, { exact: true }),
          specs.getByRole('heading', { name: 'Specifications', exact: true }),
          ...await specs.getByRole('term').or(specs.getByRole('definition')).all(),
          page.getByRole('link', { name: 'Back to laptops', exact: true }),
          page.getByRole('button', { name: 'Add to cart', exact: true }),
        ]) await expectUnclipped(element);
      });
    });
  });
}
