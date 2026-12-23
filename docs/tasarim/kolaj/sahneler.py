import json,sys
def q(sek,renk,x,y,b,aci=0): return dict(sekil=sek,renk=renk,x=x,y=y,b=b,aci=aci)
def n(ad,x,y,b,aci=0,mono=None,ayna=False):
    d=dict(n=ad,x=x,y=y,b=b,aci=aci)
    if mono:d['mono']=mono
    if ayna:d['ayna']=True
    return d
g,m='gece','murekkep'
S={
'kazu':[q('isin','',640,230,420),q('kagit',g,430,470,420,-5),n('kagitlar',200,430,470,4,g),n('lamba',740,330,500,3,m),n('daktilo',490,500,380,-4),n('fincan',800,620,190,6),n('kalem',190,660,130,-12)],
'yol':[q('daire','sari',590,260,420),q('dag',g,470,500,420),q('bulut3','',190,180,130),n('merdiven',690,380,620,-5,m),n('tabela',420,390,640,3),n('canta',230,560,350,5),n('pusula',820,620,230,-8)],
'yazma':[q('daire','turuncu',330,300,420),q('kagit','krem',560,430,460,6),n('defter',560,450,380,-6),n('makas',240,330,300,20,m),n('kalem',700,250,240,8),n('silgi',800,600,130,-10),n('fincan',230,600,230,4,g)],
'rehberler':[q('isin','',600,240,430),q('kagit',g,430,520,380,3),n('kure',700,400,480,4,m),n('kitaplar',400,400,620,-2),n('pusula',170,560,260,8),n('baykus',780,560,330,-3,g)],
'rehber-tez':[q('daire','sari',520,300,440),q('dag',g,480,540,360),n('merdiven',330,390,640,6,m),n('kitaplar',620,470,520,2),n('sapka',620,170,150,-8),n('fincan',850,650,150,5,g)],
'rehber-makale':[q('kagit','turuncu',480,400,460,-6),n('dolmakalem',760,330,430,6,m),n('zarf',440,430,360,-7),n('kagitucak',650,150,140,10),n('kase',210,560,280,8,g)],
'rehber-etik':[q('daire','turuncu',480,300,430),n('dosya',480,600,250,3,g),n('terazi',480,330,540,-2),n('ayna',800,480,400,-14,m)],
'rehber-kontrol':[q('kagit',g,480,400,470,4),n('pano',470,370,440,-3),n('kalem',780,580,220,10),n('calar',190,560,260,-7,m)],
'rehber-kaynakca':[q('isin','',250,250,360),q('kagit',g,520,470,400,-4),n('fis',510,430,470,2),n('etiket',800,250,230,14),n('kitaplar',180,500,380,-5,m)],
'tespit':[q('daire','sari',470,320,470),q('kagit',g,470,620,240,2),n('robot',330,390,600,-4),n('papagan',650,380,560,4,g),n('durbun',500,650,210,-8,m)],
'ara':[q('isin','',690,220,380),q('kagit',g,430,480,400,5),n('fis',330,430,460,-3,m),n('durbun',620,480,380,8),n('pusula',840,240,200,-6)],
'kaydettiklerim':[q('daire','turuncu',560,310,430),n('dosya',560,300,280,8,g),n('sandik',470,500,400,-2),n('etiket',780,560,220,-10),n('anahtarlik',190,340,250,10,m)],
'fiyatlar':[q('daire','sari',470,350,480),n('abakus',300,340,430,-6,g),n('kumbara',590,470,390,4),n('hesap',760,240,220,8,m)],
'hukuki':[q('kagit',g,470,420,440,-4),n('dosya',430,560,300,-3,m),n('terazi',560,350,540,3),n('kase',230,330,300,-10)],
'giris':[q('isin','',560,240,420),q('kagit',g,480,560,330,3),n('kapi',500,390,680,2),n('anahtarlik',760,480,300,-10,m),n('zil',240,630,190,-4)],
'kayit':[q('daire','sari',520,280,440),q('dag',g,480,560,330),n('kapi',640,390,660,-3,m),n('canta',360,480,430,5),n('ayak3',640,660,220,-4)],
'parola':[q('daire','turuncu',450,340,440),n('kilit',430,370,500,-6),n('anahtarlik',700,480,380,12,g)],
'hesap':[q('kagit',g,470,420,420,5),n('sira',400,500,370,-2,m),n('canta',600,330,390,6),n('polaroid',230,250,300,-9),n('takvim',800,600,230,8)],
'bulunamadi':[q('daire','sari',480,290,440),q('dag',g,470,560,340),q('bulut7','',780,170,150),n('tabela',560,390,660,-9),n('ayak1',280,640,230,5,m),n('ucurtma',250,260,380,6)],
'bakim':[q('kagit',g,470,430,430,-4),n('merdiven',700,380,600,-6,m),n('alet',400,500,400,3),n('guguk',220,250,400,-5,m)],
'fiyat-odeme':[],
'pratik':[q('isin','',480,300,480),n('tahtaat',520,430,470,3,g),n('topac',240,520,330,-10),n('tebesir',780,640,220,8)],
'kalemcik':[q('daire','turuncu',470,320,440),n('hedef',560,360,440,4),n('kalem',330,480,380,-8),n('calar',780,600,230,6,g)],
'atif-agi':[q('kagit',g,480,400,420,-3),n('pano',480,330,430,3,m),n('mektup',300,570,270,-6),n('guvercin',740,430,400,6)],
'alt-tren':[n('tren',480,300,140,0)],
# one small spot per thesis stage
'asama-danisman':[q('daire','sari',300,280,360),n('baykus',300,310,460,3)],
'asama-konu':[q('daire','turuncu',300,280,360),n('pusula',300,310,430,-6)],
'asama-dersler':[q('daire','sari',300,260,340),n('sira',310,330,330,3)],
'asama-yeterlik':[q('kagit',g,300,300,340,6),n('calar',300,300,420,-6)],
'asama-oneri':[q('daire','turuncu',300,280,370),n('zarf',310,310,300,-7)],
'asama-izleme':[q('daire','sari',300,280,360),n('takvim',300,310,380,-4)],
'asama-yazim':[q('kagit',g,300,300,340,-5),n('daktilo',310,310,340,-4)],
'asama-teslim':[q('daire','turuncu',300,270,350),n('posta',300,310,460,4)],
'asama-savunma':[q('daire','sari',300,250,360),n('megafon',300,300,330,-8)],
'asama-sonrasi':[q('isin','',300,270,440),n('rozet',300,310,430,-4)],
}
del S['fiyat-odeme']
json.dump({k:dict(boy=[600,620] if k.startswith('asama') else [960,800],katman=v) for k,v in S.items()},open(sys.argv[1],'w'),ensure_ascii=False,indent=0)
