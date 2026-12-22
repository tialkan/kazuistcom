import { ortak } from '@kazuist/i18n';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';
import { BosDurum, Dugme } from '@kazuist/ui';

/** 404 body, rendered by app/not-found.tsx inside the shell. */
export function Bulunamadi() {
  const t = ortak();
  return (
    <div className="sayfa">
      <p className="ust-etiket kz-mono">404</p>
      <h1 className="kz-gorunmez">{t.durum.bulunamadiBaslik}</h1>
      <Kolaj ad="bulunamadi" className="kolaj kolaj--durum" boyut="22rem" />
      <BosDurum
        baslik={t.durum.bulunamadiBaslik}
        aciklama={<p>{t.durum.bulunamadiAciklama}</p>}
        eylem={
          <>
            <Dugme href="/">{t.durum.anaSayfaya}</Dugme>
            <Dugme href="/ara" tur="ikincil">
              {t.durum.aramaya}
            </Dugme>
          </>
        }
      />
    </div>
  );
}
