/**
 * The editor holds no tables or images yet, so pasting or dropping them leaves them out. This counts what was left
 * out, so the student hears it at the moment it happens and not at submission.
 */
export interface Dusen {
  tablo: number;
  gorsel: number;
}

export function dusenler(html: string, dosyalar: Iterable<{ type: string }> = []): Dusen {
  const h = html.replace(/<!--[\s\S]*?-->/g, '');
  const say = (r: RegExp) => h.match(r)?.length ?? 0;
  return {
    tablo: say(/<table[\s/>]/gi),
    gorsel: h
      ? say(/<(?:img|svg|object|video|canvas)[\s/>]/gi)
      : [...dosyalar].filter((f) => f.type.startsWith('image/')).length,
  };
}
