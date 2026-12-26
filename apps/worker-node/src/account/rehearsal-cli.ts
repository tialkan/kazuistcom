import { safeErrorFields } from '@kazuist/log';
import { text } from 'node:stream/consumers';
import pg from 'pg';
import { rehearsalAccounts, type LineState } from './rehearsal-accounts.ts';

/**
 * dist/rehearsal-accounts.js, run by hand in the worker-node container (docs/runbook/ilk-kurulum.md 7):
 *   node dist/rehearsal-accounts.js < list              lists
 *   node dist/rehearsal-accounts.js --delete=5 < list   closes and purges; 5 is the count the listing printed
 * Prints line numbers of the list, never an address.
 */
const words: Record<LineState, string> = {
  open: 'açık',
  closed: 'kapalı, silinmeyi bekliyor',
  absent: 'hesap yok ya da silinmiş',
  not_rehearsal: 'REDDEDİLDİ: prova adresi değil',
  administrator: 'REDDEDİLDİ: yönetici hesabı',
  subscription: 'REDDEDİLDİ: aboneliği var, /hesap/verilerim sayfasından silinir',
};

const say = (line: string) => void process.stdout.write(`${line}\n`);
const complain = (line: string) => void process.stderr.write(`${line}\n`);

const args = process.argv.slice(2);
const flag = /^--delete=(\d+)$/.exec(args[0] ?? '');
const url = process.env.DATABASE_URL;
if (args.length > 1 || (args.length === 1 && !flag) || process.stdin.isTTY || !url) {
  complain(
    'kullanım: node dist/rehearsal-accounts.js [--delete=<sayı>] < adres-listesi (DATABASE_URL gerekir)',
  );
  process.exit(2);
}

const db = new pg.Client({ connectionString: url });
try {
  await db.connect();
  const report = await rehearsalAccounts(db, await text(process.stdin), flag ? Number(flag[1]) : undefined);
  for (const l of report.lines) say(`satır ${l.line}: ${words[l.state]}`);
  say(`silinebilecek hesap: ${report.count}`);
  if (report.outcome === 'listed') say('Hiçbir şey değişmedi. Silmek için: --delete=<bu sayı>');
  else if (report.outcome === 'queued')
    say('Hesaplar kapatıldı, silme sırada. Bir dakika sonra yeniden listeleyin.');
  else {
    complain(
      report.outcome === 'refused_line'
        ? 'Hiçbir şey silinmedi: reddedilen satırları listeden çıkarın.'
        : 'Hiçbir şey silinmedi: verilen sayı listedeki hesap sayısı değil.',
    );
    process.exitCode = 1;
  }
} catch (err) {
  // The message of a database error can carry an address; only its class and code are printed.
  complain(JSON.stringify(safeErrorFields(err)));
  process.exitCode = 1;
} finally {
  await db.end().catch(() => undefined);
}
