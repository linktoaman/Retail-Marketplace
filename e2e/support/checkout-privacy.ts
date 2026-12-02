import { expect, type Frame, type Page, type Request } from '@playwright/test';

export async function watchCheckoutPrivacy(page: Page) {
  const context = page.context();
  const session = await context.newCDPSession(page);
  const requests: Request[] = [];
  const addresses = [page.url()];
  const writes: string[] = [];
  const request = (entry: Request) => requests.push(entry);
  const navigation = (frame: Frame) => {
    if (frame === page.mainFrame()) addresses.push(frame.url());
  };
  const storageWrite = ({ key, newValue }: { key: string; newValue: string }) => {
    writes.push(key, newValue);
  };
  session.on('DOMStorage.domStorageItemAdded', storageWrite);
  session.on('DOMStorage.domStorageItemUpdated', storageWrite);
  await session.send('DOMStorage.enable');
  context.on('request', request);
  page.on('framenavigated', navigation);

  return {
    async expectNoExposure(values: string[]) {
      const state = await context.storageState({ indexedDB: true });
      const currentStorage = await page.evaluate(() => [Object.entries(localStorage), Object.entries(sessionStorage)]);
      const requestsSeen = await Promise.all(requests.map(async entry => [
        entry.url(), entry.postData() ?? '', JSON.stringify(await entry.allHeaders()),
      ]));
      expectNoValues(requestsSeen.flat(), values, 'Network requests');
      expectNoValues([...addresses, page.url()], values, 'Browser address');
      expectNoValues([...writes, JSON.stringify(state), JSON.stringify(currentStorage)], values, 'Browser storage');
    },
    async stop() {
      context.off('request', request);
      page.off('framenavigated', navigation);
      await session.detach();
    },
  };
}

function decoded(text: string) {
  return text.replace(/\+/g, ' ').replace(/(?:%[\da-f]{2})+/gi, encoded => {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  });
}

function expectNoValues(entries: string[], values: string[], source: string) {
  const representations = entries.flatMap(entry => [entry, decoded(entry)]);
  for (const value of new Set(values.filter(Boolean))) {
    expect(representations.some(entry => entry.includes(value)), `${source} must not contain ${JSON.stringify(value)}`).toBe(false);
  }
}
