import tr from '@kazuist/i18n/tr/kazu.json';
import { DISIPLINLER, type Disiplin } from '../_cekirdek/disiplin.ts';
import {
  azamiYariyil,
  DUZEYLER,
  EN_COK_SAYILMAYAN,
  metinMaddeleri,
  sorulanAsamalar,
  type AsamaId,
  type Duzey,
} from '../_cekirdek/yolculuk.ts';
import { kurumVerisi, type KurumVerisi } from './kurum.ts';

/** What the setup asks at one level of study. */
interface DuzeySorusu {
  id: Duzey;
  ad: string;
  aciklama: string;
  /** Longest semester that can be chosen. */
  sonYariyil: number;
  /** Longest programme of the regulation, and its article. */
  azami: number;
  madde: string;
  yariyilIpucu: string;
  asamalar: readonly { id: AsamaId; ad: string; ne?: string }[];
}

export interface KurVerisi {
  metin: Omit<typeof tr.yol.kur, 'biten' | 'bitenYl' | 'bitenNe'>;
  duzeyler: readonly DuzeySorusu[];
  enCokSayilmayan: number;
  disiplin: { etiket: string; yok: string; ipucu: string; secenek: readonly (readonly [Disiplin, string])[] };
  /** Null until the data about the universities are here: the questions are not asked then. */
  kurum: KurumVerisi | null;
}

/**
 * The questions of the setup with their rules worked out. Called on the server: the first question is the first thing a
 * beginner sees, and the rules, texts and instructions of the whole journey need not arrive before it.
 */
export function kurVerisi(): KurVerisi {
  const { biten, bitenYl, bitenNe, ...metin } = tr.yol.kur;
  const D = tr.disiplin;
  return {
    metin,
    duzeyler: DUZEYLER.map((d) => ({
      id: d,
      ad: tr.yol.duzey[d],
      aciklama: metin.duzey.aciklama[d],
      // One more than the longest programme, so a student past the limit can say so and see the warning, and the
      // semesters an institute may leave out of the count on top.
      sonYariyil: azamiYariyil(d) + 1 + EN_COK_SAYILMAYAN,
      azami: azamiYariyil(d),
      madde: metinMaddeleri(d).program,
      yariyilIpucu: metin.yariyil.ipucu.replace('{program}', metinMaddeleri(d).program),
      asamalar: sorulanAsamalar(d).map((id) => ({
        id,
        ad: d === 'yl' && id === 'oneri' ? bitenYl.oneri : biten[id as keyof typeof biten],
        ...(id === 'yeterlik' || id === 'izleme' ? { ne: bitenNe[id] } : {}),
      })),
    })),
    enCokSayilmayan: EN_COK_SAYILMAYAN,
    disiplin: {
      etiket: D.etiket,
      yok: D.yok,
      ipucu: D.ipucu,
      secenek: DISIPLINLER.map((d) => [d, D.ad[d]] as const),
    },
    kurum: kurumVerisi(),
  };
}
