import { describe, expect, it } from 'vitest';
import { BODY_MAX_BYTES, BodyTooLarge, readForm, readJson, readText, withReadBody } from '../body.ts';
import { endless } from './endless.ts';

const post = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/', { method: 'POST', body, headers });

describe('request bodies', () => {
  it.each([
    ['readJson', readJson],
    ['readText', readText],
    ['readForm', readForm],
    ['withReadBody', withReadBody],
  ])('%s stops at the limit while the body still arrives', async (_name, read) => {
    const { req, state } = endless();
    await expect(read(req)).rejects.toBeInstanceOf(BodyTooLarge);
    expect(state.cancelled).toBe(true);
    expect(state.sent).toBeLessThanOrEqual(BODY_MAX_BYTES + 3 * 16 * 1024);
  });

  it('does not read a body whose declared length is over the limit', async () => {
    const { req, state } = endless({ 'content-length': String(BODY_MAX_BYTES + 1) });
    await expect(readJson(req)).rejects.toBeInstanceOf(BodyTooLarge);
    expect(state.sent).toBeLessThanOrEqual(16 * 1024);
  });

  it('a small declared length buys nothing', async () => {
    const { req } = endless({ 'content-length': '10' });
    await expect(readJson(req)).rejects.toBeInstanceOf(BodyTooLarge);
  });

  it('counts bytes, not characters, and takes a body of exactly the limit', async () => {
    expect(await readText(post('a'.repeat(100)), 100)).toHaveLength(100);
    await expect(readText(post('ş'.repeat(51)), 100)).rejects.toBeInstanceOf(BodyTooLarge);
  });

  it('reads what fits', async () => {
    expect(await readJson(post('{"ad":"Işık"}'))).toEqual({ ad: 'Işık' });
    expect(await readJson(post('{'))).toBeUndefined();
    expect(await readJson(new Request('http://localhost:3000/', { method: 'POST' }))).toBeUndefined();
    const form = await readForm(post('token=abc', { 'content-type': 'application/x-www-form-urlencoded' }));
    expect(form?.get('token')).toBe('abc');
    expect(await readForm(post('x', { 'content-type': 'text/plain' }))).toBeNull();
    const again = await withReadBody(post('{"a":1}', { 'content-type': 'application/json', cookie: 'a=b' }));
    expect(again.method).toBe('POST');
    expect(again.headers.get('content-type')).toBe('application/json');
    expect(await again.json()).toEqual({ a: 1 });
  });
});
