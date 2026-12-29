/**
 * Rules of /kazu/konu, on top of kazu.css: one question on a screen, made for a phone first.
 *
 * page.tsx prints them into the page. As konu.css they were a fourth stylesheet of 1.8 KB; on a phone it held a connection
 * the scripts were waiting for, and LCP came about 130 ms later (together with the split in KonuAcici.tsx). Nothing processes this text: no @import, no nesting.
 */
export const KONU_STILI = `
.konu-ic {
  max-width: 640px;
  margin: 0 auto;
  padding: 16px;
}
.kazu-konu h1 {
  margin: 0 0 8px;
  font-size: var(--kz-text-2xl);
  font-weight: 600;
  line-height: var(--kz-leading-tight);
}
.kazu-konu h1:focus,
.kazu-konu h2:focus {
  outline: none;
}
.kazu-konu h2 {
  margin: 0 0 4px;
  font-size: 1.1rem;
}
.konu-ic p {
  margin: 0 0 10px;
}
.konu-ilerleme {
  display: block;
  margin-bottom: 4px;
  color: var(--kz-color-text-muted);
  font-family: var(--kz-font-body);
  font-size: 0.9rem;
  font-weight: 400;
}
.konu-ic .kazu-alan {
  grid-template-columns: minmax(0, 1fr);
  margin-bottom: 8px;
}
.konu-ic p:empty {
  display: none;
}
.konu-ileri {
  width: 100%;
  margin-bottom: 8px;
}
.konu-ic .konu-yollar {
  display: flex;
  flex-wrap: wrap;
  gap: 0 24px;
  margin: 4px 0;
}
.konu-ic .konu-yollar .kazu-ikincil {
  margin-right: -12px;
}
.konu-ic .yol-kart {
  margin: 8px 0 0;
}
.konu-is {
  margin: 4px 0 8px;
  padding: 8px 14px;
  border-left: 4px solid var(--kz-color-text);
  background: var(--kz-color-surface-muted);
  overflow-wrap: anywhere;
}
.konu-arama {
  margin: 12px 0;
}
/* said already by the heading above it */
.konu-arama h3 {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.konu-arama .yol-orada p {
  margin-bottom: 6px;
}
.konu-uyari {
  margin: 0 0 12px;
  padding: 10px 14px;
  border: 1px solid var(--kz-color-danger);
  color: var(--kz-color-danger);
  font-weight: 600;
}
.konu-bildirim {
  overflow-wrap: anywhere;
}
.konu-bildirim a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: inherit;
}
.konu-tanitim {
  padding-top: 12px;
}
.konu-adaylar ~ .kazu-ikincil {
  margin-bottom: 8px;
}
.konu-ic .konu-not {
  margin-top: 12px;
}
.konu-yedek {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 8px;
  /* the age and both buttons on one line of a narrow phone */
  font-size: 0.875rem;
}
.konu-ic .konu-yedek .kazu-yedek,
.konu-yedek .kazu-metin-dugme {
  font-size: inherit;
}
.konu-ic .konu-yedek .kazu-yedek,
.konu-yedek .kazu-yedekten {
  margin: 0;
}
.konu-ic .konu-yedek [role='status'] {
  flex-basis: 100%;
  margin: 0;
}
.konu-ornek {
  margin: 0;
}
.konu-ornek dt {
  color: var(--kz-color-text-muted);
  font-size: 0.9rem;
}
.konu-ornek dd {
  margin: 0 0 8px;
}
.konu-liste,
.konu-yanyana {
  margin: 0;
  padding: 0;
  list-style: none;
}
.konu-liste li > span,
.konu-liste li > small {
  display: block;
  overflow-wrap: anywhere;
}
.konu-liste li {
  padding-bottom: 6px;
}
.konu-liste [aria-current] button {
  font-weight: 600;
}
.konu-yanyana button {
  width: 100%;
  padding: 4px 0;
  border: 0;
  border-bottom: 1px solid var(--kz-color-border);
  background: none;
  color: inherit;
  text-align: left;
}
.konu-yanyana small {
  display: block;
}
/* two lines of each sentence are enough to recall it; its question, or choosing the candidate, shows the whole */
.konu-ic .konu-kisalt {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.konu-denetim label + label {
  border-top: 0;
}
.konu-ic .konu-denetim label {
  padding: 6px 0;
}
.konu-ic .konu-denetim {
  margin: 0 0 8px;
}
.konu-adaylar {
  display: grid;
  gap: 8px;
}
.konu-adaylar legend {
  margin-bottom: 6px;
  font-weight: 600;
}
.konu-adaylar label {
  display: flex;
  gap: 10px;
  min-height: 44px;
  padding: 10px 12px;
  box-sizing: border-box;
  border: 1px solid var(--kz-color-text-muted);
  border-radius: var(--kz-radius-sm);
  background: var(--kz-color-surface);
  overflow-wrap: anywhere;
  cursor: pointer;
}
/* with seven checks under them, the others are only told apart; the chosen one is read */
.konu-ic .konu-adaylar .konu-kisalt {
  -webkit-line-clamp: 1;
}
.konu-ic .konu-adaylar .secili .konu-kisalt {
  -webkit-line-clamp: 3;
}
.konu-adaylar .secili {
  border-color: var(--kz-color-focus);
  box-shadow: inset 0 0 0 1px var(--kz-color-focus);
}
.konu-adaylar input {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin: 2px 0 0;
  accent-color: var(--kz-color-text);
}
.konu-adaylar label > span {
  min-width: 0;
}
.konu-adaylar small {
  display: block;
}
@media (min-width: 48rem) {
  .konu-ic {
    max-width: 760px;
    padding: 32px 16px 40px;
  }
  .kazu-konu h1 {
    font-size: var(--kz-text-3xl);
  }
  .konu-ileri {
    width: auto;
  }
  .konu-yanyana {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px 20px;
    margin-bottom: 12px;
  }
  .konu-ic .konu-yanyana .konu-kisalt,
  .konu-ic .konu-adaylar .konu-kisalt,
  .konu-ic .konu-adaylar .secili .konu-kisalt {
    -webkit-line-clamp: 5;
  }
  .konu-adaylar {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  }
  .konu-adaylar legend {
    grid-column: 1 / -1;
  }
}
`;
