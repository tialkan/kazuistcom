import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import {
  acknowledgementKinds,
  ConsentInput,
  consentKinds,
  privacyNoticeKinds,
  type ConsentKind,
} from '../src/index.ts';

const spec = parse(readFileSync(fileURLToPath(new URL('../openapi.yaml', import.meta.url)), 'utf8')) as {
  components: {
    schemas: Record<
      string,
      { required?: string[]; properties?: Record<string, { type?: string }>; enum?: string[] }
    >;
  };
};
const version = '2026-12-23.1';
/** The kinds of contract v1.7, in their order. */
const v17 = [
  'aydinlatma',
  'acik_riza_analitik',
  'acik_riza_pazarlama',
  'kullanim_kosullari',
  'on_bilgilendirme',
  'mesafeli_sozlesme',
  'cayma_istisnasi',
  'yz_aktarim',
  'abonelik_sozlesmesi',
  'yillik_taahhutname',
  'yz_ucretsiz_katman',
];

describe('contract v1.8 (ADR-0044): terms, privacy notice and permission are different records', () => {
  it('accepts every body a v1.7 client can send, unchanged', () => {
    expect(consentKinds.slice(0, v17.length)).toEqual(v17);
    for (const kind of v17)
      for (const granted of [true, false])
        expect(ConsentInput.parse({ kind, version, granted })).toEqual({ kind, version, granted });
  });

  it('keeps the response shape a v1.7 client reads', () => {
    const consent = spec.components.schemas.Consent;
    expect(consent?.required).toEqual(['kind', 'version', 'granted', 'at']);
    expect(consent?.properties?.granted?.type).toBe('boolean');
  });

  it('records that a notice was shown or read and that the user is an adult, and refuses false for them', () => {
    expect([...acknowledgementKinds]).toEqual(['aydinlatma_sunuldu', 'aydinlatma_okundu', 'yas_beyani']);
    for (const kind of acknowledgementKinds) {
      expect(ConsentInput.safeParse({ kind, version, granted: true }).success, kind).toBe(true);
      expect(ConsentInput.safeParse({ kind, version, granted: false }).success, kind).toBe(false);
      expect(ConsentInput.safeParse({ kind, version }).success, kind).toBe(false);
    }
  });

  it('leaves marketing a free choice that can be refused and withdrawn', () => {
    const kind: ConsentKind = 'acik_riza_pazarlama';
    expect(ConsentInput.safeParse({ kind, version, granted: false }).success).toBe(true);
    expect((acknowledgementKinds as readonly string[]).includes(kind)).toBe(false);
  });

  it('counts the rows of earlier clients as the privacy notice and nothing else', () => {
    expect([...privacyNoticeKinds]).toEqual(consentKinds.filter((k) => k.startsWith('aydinlatma')));
  });

  it('still rejects unknown fields', () => {
    expect(ConsentInput.safeParse({ kind: 'yas_beyani', version, granted: true, yas: 17 }).success).toBe(
      false,
    );
  });
});
