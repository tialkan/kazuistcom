import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ortak } from '@kazuist/i18n';
import byok from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { gorunenPlanlar, islemler, paketler, planlar } from './fiyatlar.ts';
import FiyatlarSayfasi, { generateMetadata } from './page.tsx';

const GUNLUK = 'Günlük hak: 2 kaynaklı özet';
const PROMO = '50 promosyon kredisi';
const PROMO_KURALI = ortak().fiyatlar.kural['2'];
const html = () => renderToStaticMarkup(<FiyatlarSayfasi />);

const sales = (open: boolean) => {
  for (const k of ['IYZICO_API_KEY', 'IYZICO_SECRET_KEY', 'IYZICO_MERCHANT_ID'])
    vi.stubEnv(k, open ? 'yer-tutucu' : '');
};
const platformAi = (on: boolean) => {
  vi.stubEnv('OPENROUTER_API_KEY', on ? 'yer-tutucu' : '');
  vi.stubEnv('ANTHROPIC_API_KEY', '');
  vi.stubEnv('AI_DAILY_BUDGET_TRY', on ? '500' : '');
};

afterEach(() => vi.unstubAllEnvs());

/** /fiyatlar in payments-off launch mode (K-09) and with sales open; BYOK is offered either way (K-08). */
describe('/fiyatlar sales state', () => {
  it('without iyzico credentials says that nothing is sold, and shows no package, plan or term of the trade', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '1');
    sales(false);
    for (const on of [true, false])
      for (const moduller of ['', '-ara,-yazma,-tespit,-kaydettiklerim']) {
        platformAi(on);
        vi.stubEnv('KAZUIST_MODULLER', moduller);
        const h = html();
        expect(h).toContain('data-testid="satis-kapali"');
        expect(h).toContain('Kredi satışı henüz açılmadı');
        expect(h).toContain('href="/hesap/yz-anahtari"');
        expect(h).toContain(ortak().anahtarsiz);
        expect(h).not.toContain('href="/odeme');
        expect(h).not.toMatch(/BYOK|<table|promosyon|KDV|\d TL/);
        for (const p of paketler) expect(h).not.toContain(p.ad);
        // The allowance is a sourced summary: said only where the server gives one.
        expect(h.includes(ortak().fiyatlar.kapali.gunluk)).toBe(on && !moduller);
        const { aciklama, aciklamaYorum } = ortak().fiyatlar.kapali;
        vi.stubEnv('KAZUIST_KAZU_YORUM', '');
        expect(generateMetadata().description).toBe(`${aciklama} ${aciklamaYorum}`);
        vi.stubEnv('KAZUIST_KAZU_YORUM', '0');
        expect(generateMetadata().description).toBe(aciklama);
        vi.stubEnv('KAZUIST_KAZU_YORUM', '');
      }
  });

  it('with sales open the plans, packages, operations and rules are all there', () => {
    sales(true);
    platformAi(true);
    const h = html();
    for (const x of [...planlar, ...paketler, ...islemler]) expect(h).toContain(x.ad);
    for (const k of Object.values(ortak().fiyatlar.kural)) expect(h).toContain(k);
    expect(generateMetadata().description).toBe(ortak().fiyatlar.aciklama);
  });

  it('with sales open drops the note but keeps the BYOK option', () => {
    sales(true);
    platformAi(true);
    const h = html();
    expect(h).not.toContain('satis-kapali');
    expect(h).toContain('href="/hesap/yz-anahtari"');
  });
});

/** The offer follows the server configuration: no daily allowance without platform AI, no promo without sales. */
describe('/fiyatlar platform AI state', () => {
  it('platform AI on and sales open: plan 4.2 verbatim, promo credits and their rule included', () => {
    sales(true);
    platformAi(true);
    const h = html();
    expect(h).toContain(GUNLUK);
    expect(h).toContain(PROMO);
    expect(h).toContain(PROMO_KURALI);
    expect(h).toContain(ortak().fiyatlar.giris);
  });

  it('platform AI off, sales open: no daily allowance or promo, the own key is the way to a summary', () => {
    sales(true);
    platformAi(false);
    const h = html();
    expect(h).not.toContain(GUNLUK);
    expect(h).not.toContain('günlük ücretsiz hakla');
    expect(h).not.toContain(PROMO);
    expect(h).not.toContain(PROMO_KURALI);
    expect(h).toContain(byok.teklif.girisByok);
    expect(h).toContain(byok.teklif.ucretsizKrediByok);
    expect(h).toContain('href="/hesap/yz-anahtari"');
  });

  it('says who needs an account: nobody without /ara, otherwise what it is needed for', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '1');
    sales(false);
    expect(html()).toContain(ortak().fiyatlar.kapali.hesapsiz);
    sales(true);
    platformAi(false);
    vi.stubEnv('KAZUIST_MODULLER', '-ara,-yazma,-tespit,-kaydettiklerim');
    expect(html()).toContain('Herkes; hesap gerekmez');
    vi.stubEnv('KAZUIST_MODULLER', '');
    expect(html()).not.toContain('hesap gerekmez');
    expect(html()).toContain('kaynaklı özet ve kaydetme için hesap gerekir');
    platformAi(true);
    expect(html()).toContain('günlük hak için hesap gerekir');
    expect(html()).not.toContain('Hesabı olan herkes');
  });

  it('a platform key without AI_DAILY_BUDGET_TRY counts as platform AI off', () => {
    sales(true);
    platformAi(false);
    vi.stubEnv('OPENROUTER_API_KEY', 'yer-tutucu');
    expect(html()).toContain(byok.teklif.girisByok);
  });

  it('only the free plan row changes; BYOK and credit rows stay as in plan 4.2', () => {
    for (const platformYz of [true, false])
      for (const satisAcik of [true, false]) {
        const rows = gorunenPlanlar({ platformYz, satisAcik });
        expect(rows.slice(1)).toEqual(planlar.slice(1));
      }
    const [ucretsiz, ...oteki] = gorunenPlanlar({ platformYz: true, satisAcik: true });
    expect([{ ...ucretsiz, kime: planlar[0]?.kime }, ...oteki]).toEqual(planlar);
  });
});
