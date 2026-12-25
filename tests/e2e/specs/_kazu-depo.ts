/** Reads the /kazu draft where it is kept (IndexedDB), for the specs that check what was really stored. */
import type { Page } from '@playwright/test';

const oku = (page: Page, depo: 'taslak' | 'ayrilan') =>
  page.evaluate(
    (ad) =>
      new Promise<string>((coz) => {
        const r = indexedDB.open('kazuist-kazu');
        // the page has not made the database yet: do not make an empty one in its place
        r.onupgradeneeded = () => r.transaction?.abort();
        r.onerror = () => coz('');
        r.onsuccess = () => {
          const g = r.result.transaction(ad).objectStore(ad).getAll();
          g.onsuccess = () => {
            coz((g.result as { veri: string }[]).map((k) => k.veri).join('\n'));
            r.result.close();
          };
        };
      }),
    depo,
  );

export const kayitliMetin = (page: Page) => oku(page, 'taslak');
export const ayrilanMetinleri = (page: Page) => oku(page, 'ayrilan');

/** What a reload would bring back: the copy a closing page left aside, or else the stored record. */
export async function geriGelecek(page: Page) {
  const kuyruk = await page.evaluate(() => localStorage.getItem('kazu.taslak.kurtarma.v1'));
  return kuyruk ? (JSON.parse(kuyruk) as { veri: string }).veri : kayitliMetin(page);
}

/** Puts a text in the stored record, as a newer version of the page would have. */
export const kayitliyaYaz = (page: Page, veri: string) =>
  page.evaluate(
    (yeni) =>
      new Promise<void>((coz, reddet) => {
        const r = indexedDB.open('kazuist-kazu');
        r.onerror = () => reddet(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('taslak', 'readwrite');
          const s = tx.objectStore('taslak');
          const g = s.get('simdiki');
          g.onsuccess = () => s.put({ ...(g.result as object), veri: yeni }, 'simdiki');
          tx.oncomplete = () => {
            r.result.close();
            coz();
          };
        };
      }),
    veri,
  );
