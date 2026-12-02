import { expect, test, type APIResponse } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildArtifact, expectBytes, expectChallenge, expectNoArtifact, expectProduct,
  hostedConfigured, hostedRoot, hostSettings, profile, readProtected, withProfile,
} from '../../support/navigation-hosted';
import { navigationRecord } from '../../support/navigation-seed';
import { addSeedCart, cartLink, expectItems, heading, itemLine, main, productName } from '../../support/navigation-ui';

const criterion = 'FAC-003';
const tags = ['@FEAT-002', '@FAC-003', '@hosted'];
const listing = navigationRecord(criterion, 'listing-route', 'route');
const product = navigationRecord(criterion, 'known-product-route', 'route');
const entryPath = navigationRecord(criterion, 'entry-file', 'staticFile').path!;
const missing = navigationRecord(criterion, 'missing-script', 'staticFile');
const missingPath = missing.path!;
const html = /\btext\/html\b/i;
const javascript = /\b(?:text|application)\/(?:java|ecma)script\b/i;

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.skip(!hostedConfigured, 'Pending company-managed HTTPS demo, approved access profiles, and paired release artifacts');

for (const requester of [
  { name: 'signed-out', result: 'a sign-in challenge', fixture: 'signInRequired', setting: 'signedOut' },
  { name: 'out-of-group', result: 'an access denial', fixture: 'accessDenied', setting: 'outOfGroup' },
] as const) {
  for (const content of [
    { name: 'the storefront home', path: listing.path },
    { name: 'the storefront entry file', path: entryPath },
    { name: 'the Alder Air 13 deep link', path: product.path },
    { name: 'the deployed script', path: undefined },
  ]) {
    test.describe(`${requester.name} / ${content.name}`, () => {
      test('Protected content is withheld without approved access', { tag: tags }, async ({ browser }) => {
        const settings = hostSettings();
        const artifact = buildArtifact('active', entryPath, missingPath);
        const path = content.path ?? artifact.scriptPath;
        await test.step('Given the protected HTTPS demo is available and an approved shopper has already loaded the requested content', async () => {
          expect(navigationRecord(criterion, 'profile-approved', 'accessProfile').inApprovedGroup).toBe(true);
          if (!content.path) expect(navigationRecord(criterion, 'deployed-script', 'staticFile').pathSource).toBeTruthy();
          await withProfile(browser, 'approved', async approved => {
            const response = await readProtected(approved.request, settings.origin, path);
            await expectBytes(response, content.path ? artifact.entry : artifact.script, content.path ? html : javascript);
          });
        });
        const isolated = await test.step(`And the requester uses a separate ${requester.name} browser profile`, async () => {
          const seed = navigationRecord(criterion, `profile-${requester.name}`, 'accessProfile');
          expect(seed.expectedProtectedRead).toBe(requester.fixture);
          return profile(browser, requester.name);
        });
        try {
          const response = await test.step(`When the requester asks directly for ${content.name} without completing a new sign-in`, async () => {
            return readProtected(isolated.request, settings.origin, path);
          });
          await test.step(`Then the host responds with ${requester.result}`, async () => {
            await expectChallenge(response, settings[requester.setting]);
          });
          await test.step('And the host returns neither the storefront entry nor the requested asset bytes', async () => {
            await expectNoArtifact(response, artifact);
          });
        } finally {
          await isolated.close();
        }
      });
    });
  }
}

test('Approved access serves the deployed entry, deep link, and script', { tag: tags }, async ({ browser }) => {
  const { origin } = hostSettings();
  const artifact = buildArtifact('active', entryPath, missingPath);
  const approved = await test.step('Given the shopper is signed in and belongs to the approved group on the protected HTTPS demo', async () => {
    expect(navigationRecord(criterion, 'profile-approved', 'accessProfile').inApprovedGroup).toBe(true);
    return profile(browser, 'approved');
  });
  try {
    const page = await approved.newPage();
    const responses = await test.step('When the shopper opens the storefront home and then requests the storefront entry file directly', async () => {
      return [await readProtected(approved.request, origin, listing.path), await readProtected(approved.request, origin, entryPath)];
    });
    await test.step('Then both requests return the deployed storefront entry', async () => {
      for (const response of responses) await expectBytes(response, artifact.entry, html);
    });
    let renderedOnArrival = false;
    await test.step('When the shopper opens the Alder Air 13 deep link directly and refreshes it', async () => {
      await page.goto(new URL(product.path, origin).href);
      const rendered = await heading(page, 'Alder Air 13').waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true, () => false);
      renderedOnArrival = rendered && page.url() === new URL(product.path, origin).href;
      await page.reload();
    });
    await test.step('Then the address stays on that product and the Alder Air 13 details render both times', async () => {
      expect(renderedOnArrival, 'The product must render at its deep-link URL before refresh').toBe(true);
      await expectProduct(page, origin, product.path);
    });
    const script = await test.step('When the shopper requests the deployed script directly', async () => {
      return readProtected(approved.request, origin, artifact.scriptPath);
    });
    await test.step('Then the host returns that script with a script content type rather than the storefront entry', async () => {
      await expectBytes(script, artifact.script, javascript);
      expect((await script.body()).equals(artifact.entry)).toBe(false);
    });
  } finally {
    await approved.close();
  }
});

test('A missing asset does not fall back to the storefront entry', { tag: tags }, async ({ browser }) => {
  const { origin } = hostSettings();
  const artifact = buildArtifact('active', entryPath, missingPath);
  const approved = await test.step('Given the shopper is signed in and belongs to the approved group on the protected HTTPS demo', async () => {
    expect(navigationRecord(criterion, 'profile-approved', 'accessProfile').inApprovedGroup).toBe(true);
    return profile(browser, 'approved');
  });
  try {
    await test.step('And the requested script is absent from the deployed build', async () => {
      expect(artifact.missingAbsent).toBe(true);
      await expectBytes(await readProtected(approved.request, origin, entryPath), artifact.entry, html);
    });
    const response = await test.step('When the shopper requests that script directly', async () => {
      return readProtected(approved.request, origin, missingPath);
    });
    await test.step('Then the host returns a not-found response rather than the storefront entry', async () => {
      expect(response.status()).toBe(missing.expectedStatusWithApprovedAccess);
      await expectNoArtifact(response, artifact);
    });
  } finally {
    await approved.close();
  }
});

test('Rolling back the paired release preserves access and restores compatible cart items', { tag: [...tags, '@integrated'] }, async ({ browser }) => {
  const settings = hostSettings();
  test.skip(!settings.rollback, 'Pending operator-coordinated candidate/previous deployment pair');
  test.setTimeout(660_000);
  const { origin } = settings;
  const releases = settings.rollback!;
  const candidate = navigationRecord(criterion, 'candidate-build', 'releaseFixture');
  const previous = navigationRecord(criterion, 'previous-build', 'releaseFixture');
  const { items } = navigationRecord(criterion, candidate.savedCartRecord!, 'cart');
  const candidateBuild = buildArtifact('candidate', entryPath, missingPath);
  const previousBuild = buildArtifact('previous', entryPath, missingPath);
  await withProfile(browser, 'approved', async approved => {
    let page = await approved.newPage();
    await test.step('Given the protected HTTPS demo has a candidate build and a previous build with its matching routing and access rules', async () => {
      expect(releases.candidate.artifact).not.toBe(releases.previous.artifact);
      expect(releases.candidate.configuration).toBeTruthy();
      expect(releases.previous.configuration).toBeTruthy();
      expect(candidate.artifactFixture).not.toBe(previous.artifactFixture);
      expect(previous.configFixture).toBeTruthy();
      expect(candidateBuild.entry.equals(previousBuild.entry)).toBe(false);
      expect(candidateBuild.script.equals(previousBuild.script)).toBe(false);
      await expectBytes(await readProtected(approved.request, origin, entryPath), candidateBuild.entry, html);
      await expectBytes(await readProtected(approved.request, origin, candidateBuild.scriptPath), candidateBuild.script, javascript);
    });
    await test.step('And an approved shopper saved two Alder Air 13 laptops and one Meridian Studio 14 on the candidate build', async () => {
      await addSeedCart(page, new URL(listing.path, origin).href, items);
      await cartLink(page).click();
      await expectItems(main(page), items);
      await page.close();
    });
    await test.step('And the previous build has a different price for Alder Air 13 and does not include Meridian Studio 14', async () => {
      expect(previous.catalogExamples.find(item => item.productId === 'alder')!.priceCents)
        .not.toBe(candidate.catalogExamples.find(item => item.productId === 'alder')!.priceCents);
      expect(previous.absentProductIds).toContain('meridian');
    });
    await test.step('When the operator restores the previous build and its matching rules on the same protected host', async () => {
      const handoff = { nonce: randomUUID(), origin, ...releases.previous };
      writeFileSync(resolve(hostedRoot, 'rollback-request.json'), JSON.stringify(handoff), { mode: 0o600 });
      const receipt = resolve(hostedRoot, 'rollback-complete.json');
      await expect.poll(() => {
        if (!existsSync(receipt)) return false;
        try {
          const restored = JSON.parse(readFileSync(receipt, 'utf8'));
          return restored.nonce === handoff.nonce && restored.origin === handoff.origin
            && restored.artifact === handoff.artifact && restored.configuration === handoff.configuration;
        } catch {
          return false;
        }
      }, { timeout: 600_000, intervals: [1000, 5000], message: 'Waiting for the operator to confirm the active restored pair' }).toBe(true);
    });
    await test.step('Then the deployed entry and script come from the restored build', async () => {
      await expectBytes(await readProtected(approved.request, origin, listing.path), previousBuild.entry, html);
      await expectBytes(await readProtected(approved.request, origin, entryPath), previousBuild.entry, html);
      await expectBytes(await readProtected(approved.request, origin, previousBuild.scriptPath), previousBuild.script, javascript);
    });
    async function verifyAccess(name: 'signed-out' | 'out-of-group', challenge: typeof settings.signedOut) {
      await withProfile(browser, name, async isolated => {
        for (const path of [listing.path, product.path, previousBuild.scriptPath]) {
          const response: APIResponse = await readProtected(isolated.request, origin, path);
          await expectChallenge(response, challenge);
          await expectNoArtifact(response, previousBuild);
          await expectNoArtifact(response, candidateBuild);
        }
      });
    }
    await test.step('And signed-out requests to the home, product deep link, and restored script require sign-in without returning protected content', async () => {
      await verifyAccess('signed-out', settings.signedOut);
    });
    await test.step('And out-of-group requests to the same content are denied without returning protected content', async () => {
      await verifyAccess('out-of-group', settings.outOfGroup);
    });
    await test.step('And the approved shopper can open and refresh the Alder Air 13 deep link', async () => {
      page = await approved.newPage();
      await page.goto(new URL(product.path, origin).href);
      await expectProduct(page, origin, product.path);
      await page.reload();
      await expectProduct(page, origin, product.path);
    });
    await test.step('And an absent script still returns not found rather than the storefront entry', async () => {
      expect(previousBuild.missingAbsent).toBe(true);
      const response = await readProtected(approved.request, origin, missingPath);
      expect(response.status()).toBe(missing.expectedStatusWithApprovedAccess);
      await expectNoArtifact(response, previousBuild);
    });
    await test.step('When the shopper reopens the store in the same authorized browser profile without resetting its saved cart', async () => {
      await page.close();
      page = await approved.newPage();
      await page.goto(new URL(listing.path, origin).href);
      await cartLink(page).click();
    });
    const usd = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
    await test.step('Then Cart contains two Alder Air 13 laptops at the restored catalog price', async () => {
      await expect(heading(page, 'Cart')).toBeVisible();
      await expectItems(main(page), previous.expectedRestoredItems!);
      const price = previous.catalogExamples.find(item => item.productId === 'alder')!.priceCents;
      await expect(itemLine(main(page), 'alder')).toContainText(usd(price));
    });
    await test.step('And Meridian Studio 14 is removed and the total reflects only the retained laptops', async () => {
      for (const id of previous.absentProductIds!) {
        await expect(main(page).getByText(productName(id), { exact: true })).toHaveCount(0);
      }
      const total = usd(previous.expectedTotalCents!);
      await expect(main(page).getByText(/^(?:cart |items? )?total\b/i).filter({ hasText: total })
        .or(main(page).getByRole('row', { name: /^(?:cart |items? )?total\b/i }).filter({ hasText: total })).first()).toBeVisible();
    });
  });
});
