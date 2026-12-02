import { expect, type APIRequestContext, type APIResponse, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { heading } from './navigation-ui';

type Challenge = { status: number; locationPattern?: string; bodyPattern?: string };
type HostSettings = {
  origin: string;
  signedOut: Challenge;
  outOfGroup: Challenge;
  rollback?: {
    candidate: { artifact: string; configuration: string };
    previous: { artifact: string; configuration: string };
  };
};
export const hostedRoot = resolve(__dirname, '../.tmp/navigation-hosted');
const settingsPath = resolve(hostedRoot, 'settings.json');
export const hostedConfigured = existsSync(settingsPath);

export function hostSettings(): HostSettings {
  const settings: HostSettings = JSON.parse(readFileSync(settingsPath, 'utf8'));
  const origin = new URL(settings.origin);
  if (origin.protocol !== 'https:' || origin.origin !== settings.origin) {
    throw new Error('Hosted navigation requires the approved HTTPS origin with no path');
  }
  for (const challenge of [settings.signedOut, settings.outOfGroup]) {
    if (!Number.isInteger(challenge?.status) || !(challenge.locationPattern || challenge.bodyPattern)) {
      throw new Error('Each hosted access outcome needs a status and an approved sign-in or denial marker');
    }
  }
  return settings;
}

export function profile(browser: Browser, name: 'approved' | 'out-of-group' | 'signed-out') {
  const storageState = name === 'signed-out' ? undefined : resolve(hostedRoot, `${name}.json`);
  return browser.newContext({ storageState });
}

export async function withProfile<Result>(browser: Browser, name: Parameters<typeof profile>[1], run: (context: BrowserContext) => Promise<Result>) {
  const context = await profile(browser, name);
  try {
    return await run(context);
  } finally {
    await context.close();
  }
}

export function buildArtifact(release: 'active' | 'candidate' | 'previous', entryPath: string, missingPath: string) {
  const root = resolve(hostedRoot, release);
  const entry = readFileSync(resolve(root, `.${entryPath}`));
  const scriptTag = entry.toString().match(/<script\b[^>]*\btype=["']module["'][^>]*>/i)?.[0];
  const source = scriptTag?.match(/\bsrc=["']([^"']+)["']/i)?.[1];
  const scriptPath = source && new URL(source, 'https://artifact.invalid/');
  if (!scriptPath || scriptPath.origin !== 'https://artifact.invalid' || !scriptPath.pathname.startsWith('/assets/')) {
    throw new Error('Paired build entry does not identify a same-origin module entry in /assets/');
  }
  const scriptFile = resolve(root, `.${decodeURIComponent(scriptPath.pathname)}`);
  if (!scriptFile.startsWith(`${resolve(root, 'assets')}${sep}`)) {
    throw new Error('Paired build module path leaves the assets directory');
  }
  return {
    entry,
    scriptPath: scriptPath.pathname,
    script: readFileSync(scriptFile),
    missingAbsent: !existsSync(resolve(root, `.${missingPath}`)),
  };
}

export type BuildArtifact = ReturnType<typeof buildArtifact>;

export async function readProtected(request: APIRequestContext, origin: string, path: string) {
  try {
    return await request.get(new URL(path, origin).href, { maxRedirects: 0 });
  } catch {
    throw new Error(`Hosted GET ${path} did not return an initial response`);
  }
}

export async function expectBytes(response: APIResponse, bytes: Buffer, contentType: RegExp) {
  expect(response.status()).toBe(200);
  expect(contentType.test(response.headers()['content-type'] ?? ''), 'Expected the deployed artifact content type').toBe(true);
  expect((await response.body()).equals(bytes), 'Response bytes must match the paired release artifact').toBe(true);
}

export async function expectChallenge(response: APIResponse, challenge: Challenge) {
  expect(response.status()).toBe(challenge.status);
  if (challenge.locationPattern) {
    expect(new RegExp(challenge.locationPattern).test(response.headers().location ?? ''), 'Expected the platform redirect').toBe(true);
  }
  if (challenge.bodyPattern) {
    expect(new RegExp(challenge.bodyPattern).test(await response.text()), 'Expected the platform sign-in or denial page').toBe(true);
  }
}

export async function expectNoArtifact(response: APIResponse, artifact: BuildArtifact) {
  const body = await response.body();
  expect(body.includes(artifact.entry), 'Response must not include the storefront entry').toBe(false);
  expect(body.includes(artifact.script), 'Response must not include the deployed module bytes').toBe(false);
}

export async function expectProduct(page: Page, origin: string, path: string) {
  await expect.poll(() => page.url() === new URL(path, origin).href, { message: 'The approved product URL must be preserved' }).toBe(true);
  await expect(heading(page, 'Alder Air 13')).toBeVisible();
}
