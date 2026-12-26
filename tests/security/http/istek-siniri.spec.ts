import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { expect, test } from '@playwright/test';

/** Request body limit of the public endpoints (apps/web/src/server/body.ts): the answer does not wait for the end. */
const chunk = Buffer.alloc(64 * 1024, 97);

function answerBeforeTheEnd(url: URL, type: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const send = url.protocol === 'https:' ? httpsRequest : httpRequest;
    const req = send(
      url,
      {
        method: 'POST',
        agent: false,
        timeout: 10_000,
        headers: { 'content-type': type, origin: url.origin, 'x-forwarded-for': '198.51.100.77' },
      },
      (res) => {
        resolve(res.statusCode ?? 0);
        req.destroy();
      },
    );
    req.on('timeout', () => req.destroy(new Error('no answer while the body was open')));
    req.on('error', reject);
    for (let i = 0; i < 4; i++) req.write(chunk);
  });
}

test.describe('request body limit', () => {
  for (const [path, type, orElse] of [
    // The rate limit specs may have used up these two for this address first; then the answer is 429 and says nothing about
    // the body. istek-siniri.test.ts of the web app pins their 413.
    ['/api/v1/takedown-requests', 'application/json', 429],
    ['/api/v1/kvkk-requests/guest', 'application/json', 429],
    ['/api/v1/kvkk-requests/guest/verify', 'application/json'],
    ['/api/auth/sign-in/email', 'application/json'],
    ['/api/auth/sign-in/email', 'application/x-www-form-urlencoded'],
    ['/api/auth/email-otp/send-verification-otp', 'application/json'],
  ] as [string, string, number?][])
    test(`${path} (${type})`, async ({ baseURL }) => {
      expect([413, orElse]).toContain(await answerBeforeTheEnd(new URL(path, baseURL), type));
    });
});
