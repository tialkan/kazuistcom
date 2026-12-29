import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { outsideRequests } from './_ag.ts';
import { parcalar } from './_docx.ts';

/**
 * /kazu from start to finish with the keyboard alone (release gate row 11; WCAG 2.1.1, 2.1.2, 2.4.11). Only
 * page.keyboard moves the focus here: click(), fill(), focus() and locator.press() would jump over a trap.
 */
const editor = (page: Page) => page.getByRole('textbox', { name: 'Metin', exact: true });
const note = (page: Page) => page.getByRole('textbox', { name: 'Dipnot 1 metni' });
const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'Biçim araçları' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Presses the key until the target has the focus; a trap or an unreachable control fails at the limit. */
async function moveTo(
  page: Page,
  target: Locator,
  info: TestInfo,
  key: 'Tab' | 'Shift+Tab' | 'ArrowRight' = 'Tab',
) {
  await expect(target).toBeVisible();
  const limit = 60;
  for (let n = 1; n <= limit; n++) {
    await page.keyboard.press(key);
    if (await target.evaluate((e) => e === document.activeElement)) {
      info.annotations.push({ type: 'keyboard', description: `${n} x ${key} to ${target}` });
      return;
    }
  }
  throw new Error(`${target} did not get the focus within ${limit} presses of ${key}`);
}

/** Opens a new thesis draft and leaves the cursor in the empty paragraph under the first heading. */
async function startWriting(page: Page, info: TestInfo) {
  await page.goto('/kazu');
  // The server prints the form closed; it opens once the drafts of this browser are read.
  await expect(button(page, 'Yazmaya başla')).toBeEnabled();
  await moveTo(page, page.getByRole('radio', { name: 'Tez' }), info);
  await page.keyboard.press('Space');
  await expect(page.getByRole('radio', { name: 'Tez' })).toBeChecked();
  await moveTo(page, page.getByLabel('Çalışmanın geçici başlığı'), info);
  await page.keyboard.type('Klavye tezi');
  await moveTo(page, button(page, 'Yazmaya başla'), info);
  await page.keyboard.press('Enter');
  // The text takes the focus by itself (WCAG 2.4.3); nothing has to be pressed to get there.
  await expect(editor(page)).toBeFocused();
}

test('start, write, add a footnote, leave the editor and download the Word file', async ({
  page,
  baseURL,
}, info) => {
  const outside = await outsideRequests(page, baseURL);
  await startWriting(page, info);
  await page.keyboard.type('Denetim hakkı sınırlıdır.');
  await page.keyboard.press('ControlOrMeta+Alt+f');
  await expect(note(page)).toBeFocused();
  await page.keyboard.type('Örnek Yazar, s. 4.');
  await page.keyboard.press('Escape');
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type(' İkinci cümle.');

  await moveTo(page, button(page, 'Word olarak indir'), info, 'Shift+Tab');
  const download = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  const file = await (await download).path();
  await expect(button(page, 'Word olarak indir')).toBeFocused();
  const parts = parcalar(await readFile(file));
  expect(parts.get('word/document.xml')).toContain('Denetim hakkı sınırlıdır.');
  expect(parts.get('word/document.xml')).toContain('İkinci cümle.');
  expect(parts.get('word/document.xml')).toContain('<w:footnoteReference ');
  expect(parts.get('word/footnotes.xml')).toContain('Örnek Yazar, s. 4.');
  expect(outside).toEqual([]);
});

test('a footnote can be added from the toolbar, and Tab leaves the note', async ({ page }, info) => {
  await startWriting(page, info);
  await page.keyboard.type('Cümle.');
  // The toolbar is one tab stop: Shift+Tab goes into it, the arrows go to the tool.
  await moveTo(page, button(page, 'Bölüm başlığı, Başlık 1'), info, 'Shift+Tab');
  await moveTo(page, button(page, 'Dipnot ekle'), info, 'ArrowRight');
  await page.keyboard.press('Enter');
  await expect(note(page)).toBeFocused();
  await page.keyboard.type('Kaynak.');
  await moveTo(page, button(page, 'Metne dön'), info);
  await page.keyboard.press('Enter');
  await expect(editor(page)).toBeFocused();
  await expect(editor(page).locator('p', { hasText: 'Cümle.' })).toHaveCount(1);
});

/**
 * In a list Tab and Shift+Tab also change the level of the item (docs/istekler/kalite-kazu-klavye.md), so leaving
 * takes more presses; what must hold is that the focus gets out both ways.
 */
test('the focus gets out of a list in the editor, forwards and backwards', async ({ page }, info) => {
  await startWriting(page, info);
  await page.keyboard.type('- bir');
  await page.keyboard.press('Enter');
  await page.keyboard.type('iki');
  await expect(editor(page).locator('li')).toHaveCount(2);
  const firstStep = page.getByRole('list', { name: 'Adımlar' }).getByRole('button').first();
  await moveTo(page, firstStep, info);
  await moveTo(page, editor(page), info, 'Shift+Tab');
  await moveTo(page, button(page, 'Yedeği indir'), info, 'Shift+Tab');
});

test('the toolbar is one tab stop; arrows, Home and End move inside it and it keeps the last tool', async ({
  page,
}, info) => {
  await startWriting(page, info);
  await expect(toolbar(page).locator('button[tabindex="0"]')).toHaveCount(1);
  await moveTo(page, button(page, 'Bölüm başlığı, Başlık 1'), info, 'Shift+Tab');
  await page.keyboard.press('End');
  await expect(button(page, 'Yinele')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, 'Bölüm başlığı, Başlık 1')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(button(page, 'Yinele')).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(button(page, 'Alt başlık, Başlık 2')).toBeFocused();
  // One more press leaves the toolbar, and coming back leads to the tool used last.
  await page.keyboard.press('Shift+Tab');
  await expect(toolbar(page).locator(':focus')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(button(page, 'Alt başlık, Başlık 2')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(toolbar(page).locator(':focus')).toHaveCount(0);
});

test('Alt+F10 goes from the text to the toolbar and Escape back to the same place, and the page says so', async ({
  page,
}, info) => {
  await startWriting(page, info);
  await expect(page.getByText('Araç çubuğuna geçmek için Alt+F10')).toBeVisible();
  await expect(editor(page)).toHaveAccessibleDescription(/Alt\+F10/);
  await page.keyboard.type('Bir iki.');
  await page.keyboard.press('Alt+F10');
  await expect(button(page, 'Bölüm başlığı, Başlık 1')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type(' Üç.');
  await expect(editor(page).locator('p', { hasText: 'Bir iki. Üç.' })).toHaveCount(1);
});

test('Escape and then Tab leave a list without changing it, and the page says what Tab does there', async ({
  page,
}, info) => {
  await startWriting(page, info);
  const hint = page.getByText('Listede Tab maddeyi içeri, Shift+Tab dışarı alır.');
  await expect(hint).toBeHidden();
  await page.keyboard.type('- bir');
  await page.keyboard.press('Enter');
  await page.keyboard.type('iki');
  await expect(hint).toBeVisible();
  const before = await editor(page).locator('ul').innerHTML();
  for (const key of ['Tab', 'Shift+Tab']) {
    await page.keyboard.press('Escape');
    await page.keyboard.press(key);
    await expect(editor(page)).not.toBeFocused();
    expect(await editor(page).locator('ul').innerHTML()).toBe(before);
    await page.keyboard.press(key === 'Tab' ? 'Shift+Tab' : 'Tab');
    await expect(editor(page)).toBeFocused();
  }
  // Escape gives way for one press only: writing on brings the list keys back.
  await page.keyboard.press('Escape');
  await page.keyboard.type('.');
  await page.keyboard.press('Tab');
  await expect(editor(page)).toBeFocused();
  await expect(editor(page).locator('li li')).toHaveCount(1);
});
