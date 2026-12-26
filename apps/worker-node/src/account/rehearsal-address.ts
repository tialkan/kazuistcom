/**
 * A made up address of the closed rehearsal (docs/runbook/ilk-kurulum.md 7): the reserved domain, or a local part that
 * starts with `prova-` on any real domain. Asked by the command that deletes rehearsal accounts.
 */
export const isRehearsalAddress = (email: string): boolean =>
  /^[^\s@]+@example\.invalid$/.test(email) || /^prova-[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
