import { expect, test } from '@playwright/test';
import { catalogSeed } from '../../support/catalog-seed';
import {
  catalogControls, expectCriteria, expectDetails, expectListings, openWithCriteria, productCard, productLink, usd,
} from '../../support/catalog-ui';

const tags = { tag: ['@FEAT-001', '@FAC-003'] };
const seed = catalogSeed('FAC-003');
const navigation = seed.record('detail-navigation');
const recovery = seed.record('unknown-product-recovery');

test('Two different listings open their own details and returning preserves criteria', tags, async ({ page }) => {
  const [first, second] = seed.products(navigation.catalog, [navigation.firstProductId, navigation.secondProductId]);
  const add = page.getByRole('button', { name: navigation.expectedActionLabel, exact: true });

  await test.step('Given the shopper has searched for "14" and selected "Alder" and "Under $700" in the bundled catalog', async () => {
    await openWithCriteria(page, navigation.criteriaBeforeOpening);
  });
  await test.step('When the shopper opens "Alder Go 14"', async () => {
    await expect(productCard(page, first).getByText(usd(first.priceCents), { exact: true })).toBeVisible();
    await productLink(page, first).click();
  });
  await test.step('Then the details show that laptop\'s name, brand, listing price of $499.00, description, and five specifications', async () => {
    await expectDetails(page, first);
  });
  await test.step('And "Add to cart" is visible', async () => {
    await expect(add).toBeVisible();
  });
  await test.step('When the shopper returns to the catalog in the same session', async () => {
    await page.getByRole('link', { name: 'Back to laptops', exact: true }).click();
  });
  await test.step('Then the same search, brand, and price are selected and only "Alder Go 14" is listed', async () => {
    await expectCriteria(page, navigation.criteriaAfterReturning);
    await expectListings(page, seed.products(navigation.catalog, navigation.expectedProductIdsAfterReturning));
  });
  await test.step('When the shopper clears all criteria and opens "Northline Pro 16"', async () => {
    await catalogControls(page).clear.click();
    await expectCriteria(page, navigation.criteriaBeforeOpeningSecond);
    await expect(productCard(page, second).getByText(usd(second.priceCents), { exact: true })).toBeVisible();
    await productLink(page, second).click();
  });
  await test.step('Then the details show the Northline laptop\'s own name, brand, listing price of $1,299.00, description, and five specifications', async () => {
    await expectDetails(page, second);
  });
  await test.step('And "Add to cart" is visible', async () => {
    await expect(add).toBeVisible();
  });
});

test('An unavailable product link offers a way back to shopping', tags, async ({ page }) => {
  const browse = page.getByRole('link', { name: recovery.expectedRecoveryLabel, exact: true });
  let unavailableLink: string;

  await test.step('Given a shopper has a link to a laptop that is not in the catalog', async () => {
    unavailableLink = `/products/${encodeURIComponent(recovery.unknownLookupValue)}`;
  });
  await test.step('When the shopper opens the unavailable product link', async () => {
    await page.goto(unavailableLink);
  });
  await test.step('Then the storefront explains that the product was not found and offers a link to browse laptops', async () => {
    await expect(page.getByRole('heading', { name: 'Product not found', exact: true })).toBeVisible();
    await expect(browse).toBeVisible();
  });
  await test.step('When the shopper follows the browse link', async () => {
    await browse.click();
  });
  await test.step('Then the six bundled laptops are listed', async () => {
    await expectListings(page, seed.products(recovery.catalog, recovery.expectedProductIdsAfterRecovery));
  });
});
