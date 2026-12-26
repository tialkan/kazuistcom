/**
 * A made up address of the closed rehearsal (docs/runbook/ilk-kurulum.md 7): the reserved domain, or a local part that
 * starts with `prova-` on any real domain. The command that deletes rehearsal accounts and the sign up gate of the web app
 * (apps/web/src/server/auth/sign-up-gate.ts) both ask here. No imports: the web image has none of the worker's packages.
 */
export const isRehearsalAddress = (email: string): boolean =>
  /^[^\s@]+@example\.invalid$/.test(email) || /^prova-[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
