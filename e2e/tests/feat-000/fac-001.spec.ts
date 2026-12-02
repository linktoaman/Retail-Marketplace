import { expect, test } from '@playwright/test';
import { previewViewport } from '../../support/foundation-seed';
import { developmentPreview, productionPreview } from '../../support/previews';

const previews = [
  { name: 'npm development preview', url: developmentPreview.url },
  { name: 'served production artifact', url: productionPreview.url },
];
const screens = ['narrow screen', 'wide screen'];

for (const preview of previews) {
  for (const screen of screens) {
    test.describe(`${preview.name} / ${screen}`, () => {
      test('The storefront opens in both previews and fits the screen', {
        tag: ['@FEAT-000', '@FAC-001'],
      }, async ({ page, request }) => {
        const header = page.getByRole('banner');
        const main = page.getByRole('main');
        const footer = page.getByRole('contentinfo');

        await test.step(`Given the ${preview.name} is available without a separate application service`, async () => {
          await expect(await request.get(preview.url)).toBeOK();
        });

        await test.step(`When a shopper opens the storefront entry on the ${screen}`, async () => {
          await page.setViewportSize(previewViewport(screen));
          await page.goto(preview.url);
        });

        await test.step('Then the shopper sees the Laptop Store header, the Browse laptops heading, and the prototype notice', async () => {
          await expect(header.getByRole('link', { name: 'Laptop Store', exact: true })).toBeVisible();
          await expect(main.getByRole('heading', { name: 'Browse laptops', level: 1, exact: true })).toBeVisible();
          await expect(footer.getByText('Prototype storefront', { exact: false })).toBeVisible();
        });

        await test.step('And the header, main content, and footer fit without clipping or horizontal scrolling', async () => {
          for (const landmark of [header, main, footer]) {
            await expect(landmark).toBeVisible();
            await expect.poll(() => landmark.evaluate((region) => {
              const viewportWidth = document.documentElement.clientWidth;
              return [region, ...region.querySelectorAll('*')]
                .filter((element) => element.getClientRects().length > 0)
                .filter((element) => {
                  const { left, right } = element.getBoundingClientRect();
                  const { overflowY } = getComputedStyle(element);
                  return left < 0 || right > viewportWidth
                    || (element.clientWidth > 0 && element.scrollWidth > element.clientWidth)
                    || (element.clientHeight > 0 && ['hidden', 'clip'].includes(overflowY)
                      && element.scrollHeight > element.clientHeight);
                })
                .map((element) => element.tagName);
            })).toEqual([]);
          }
          await expect.poll(() => page.evaluate(() => {
            const root = document.documentElement;
            return Math.max(root.scrollWidth, document.body.scrollWidth) - root.clientWidth;
          })).toBeLessThanOrEqual(0);
        });
      });
    });
  }
}
