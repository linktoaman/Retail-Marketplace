import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Request } from '@playwright/test';
import { productionPreview } from '../../support/previews';
import { catalogSeed } from '../../support/catalog-seed';
import { expectCriteria, expectListings, productCard, usd } from '../../support/catalog-ui';

const tags = { tag: ['@FEAT-001', '@FAC-001'] };
const seed = catalogSeed('FAC-001');
const listing = seed.record('unfiltered-listing');
const invalid = seed.record('invalid-catalog-examples');

test('A shopper can browse the complete local catalog', tags, async ({ page }) => {
  const products = seed.products(listing.catalog, listing.expectedProductIds);
  const requests: Request[] = [];
  const completedDataRequests: Request[] = [];

  await test.step('Given the storefront has its six bundled laptops and no active criteria', async () => {
    expect(products).toHaveLength(6);
  });
  await test.step('When a shopper opens the catalog', async () => {
    page.on('request', (request) => requests.push(request));
    page.on('requestfinished', (request) => {
      if (['fetch', 'xhr'].includes(request.resourceType())) completedDataRequests.push(request);
    });
    await page.goto(productionPreview.url);
    await expectCriteria(page, listing.criteria);
  });
  await test.step('Then all six laptops are listed with their names, brands, and prices in US dollars', async () => {
    await expectListings(page, products);
    for (const product of products) {
      const card = productCard(page, product);
      await expect(card.getByText(product.brand, { exact: true })).toBeVisible();
      await expect(card.getByText(usd(product.priceCents, listing.currency), { exact: true })).toBeVisible();
    }
  });
  await test.step('And no separate request is made to retrieve catalog data', async () => {
    const catalogRequests = requests.filter((request) => !request.isNavigationRequest()
      && ['fetch', 'xhr', 'script', 'other'].includes(request.resourceType())
      && /\/(?:catalog|products)(?:\/|\.json$|$)/i.test(new URL(request.url()).pathname));
    for (const request of completedDataRequests) {
      if (catalogRequests.includes(request)) continue;
      const response = await request.response();
      if (!response?.ok()) continue;
      const body = await response.text();
      if (products.some((product) => body.includes(product.id) && body.includes(product.name))) {
        catalogRequests.push(request);
      }
    }
    const catalogUrls = catalogRequests.map((request) => request.url());
    expect(catalogUrls.length > 0, `Separate catalog requests: ${JSON.stringify(catalogUrls)}`)
      .toBe(listing.expectsSeparateCatalogRequest);
  });
});

for (const example of invalid.examples) {
  test.describe(example.defect, () => {
    test('Invalid catalog data blocks release', tags, async () => {
      const baseline = seed.products(invalid.catalog);
      const candidate = baseline.map((product) => product.id === example.productId
        ? { ...product, ...example.changes }
        : product);
      let result: { baseline: string; candidate: string };

      await test.step(`Given a release candidate has a catalog containing ${example.defect}`, async () => {
        expect(candidate).not.toEqual(baseline);
      });
      await test.step('When the catalog is checked before release', async () => {
        const validator = pathToFileURL(resolve(__dirname, '../../../frontend/src/catalog/validateCatalog.js'));
        result = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
          import { readFileSync } from 'node:fs';
          import validateCatalog from ${JSON.stringify(validator.href)};
          const { baseline, candidate } = JSON.parse(readFileSync(0, 'utf8'));
          function check(records) {
            try {
              validateCatalog(records);
              return 'accepted';
            } catch {
              return 'rejected';
            }
          }
          console.log(JSON.stringify({ baseline: check(baseline), candidate: check(candidate) }));
        `], { input: JSON.stringify({ baseline, candidate }), encoding: 'utf8' }));
      });
      await test.step('Then the catalog contract rejects the candidate', async () => {
        expect(result).toEqual({ baseline: 'accepted', candidate: example.expectedContractResult });
      });
    });
  });
}
