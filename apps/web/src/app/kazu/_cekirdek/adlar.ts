/**
 * Given names used in Türkiye, for the mask in front of an outside model. Source: Wikidata (query.wikidata.org, read
 * 2026-12-28), structured data under CC0 1.0: the given names (P735) that at least two footballers, politicians or women
 * with Turkish citizenship (P27 = Q43) carry, plus the short list of packages/casuist/src/answer/names.ts and two frequent ones that were missing. No person is
 * in this file, only names. Which of them are ordinary words too was decided by hand.
 */
const NET =
  'Abbas Abdi Abdulaziz Abdulhamit Abdulkadir Abdullah Abdurrahim Abdurrahman Abdülhak Abdülkadir ' +
  'Abdülkerim Abdüssamet Abidin Adnan Afra Agah Ahmed Ahmet Ahsen Ahu Ajda Akif Akin Aksel Alaettin Alara ' +
  'Albert Aleyna Ali Alican Alihan Alisa Aliye Alişan Almila Alparslan Alpaslan Alpay Alper Alperen ' +
  'Alptekin Amir Andaç Anıl Arda Arif Artun Arya Arzu Arzuhan Asaf Asel Asen Asena Asim Asiye Asli Aslı ' +
  'Aslıhan Asu Asude Asuman Atakan Atila Atilla Atiye Attila Avni Aybars Ayben Ayberk Aybike Aybüke Aycan ' +
  'Aydan Aydin Ayfer Aygül Aygün Ayhan Aykan Aykut Ayla Aylin Aynur Ayse Aysegül Aysel Aysu Aysun Aytaç ' +
  'Aytek Aytekin Ayten Aytul Aytuğ Aytürk Ayvaz Ayyüce Ayşe Ayşegül Ayşen Ayşenur Ayşin Azadeh Azize Azmi ' +
  'Azra Açelya Bahattin Bahire Bahriye Bahtiyar Banu Barbara Barbaros Barlas Bartu Batuhan Batur Bedia ' +
  'Bediha Bediz Bedrettin Bedri Bedriye Begüm Behice Behiç Behzat Behçet Bekir Belgin Belit Beliz Belkıs ' +
  'Belma Belçim Benal Benan Benay Bengi Bengisu Bengü Benhur Bennu Bensu Beren Berfin Berfu Beril Berin ' +
  'Beritan Berivan Berk Berkan Berkant Berkay Berkcan Berke Berkin Berna Berrin Bertan Bertuğ Besim Besime ' +
  'Betül Beyhan Beytullah Beyza Beyzanur Bige Bihter Bilal Bilgehan Bilgesu Bilkay Binnaz Binnur Bircan ' +
  'Birce Birgül Birkan Birnur Birol Birsel Birsen Burak Burcu Burhanettin Burçe Burçin Buse Buğra Buğrahan ' +
  'Bülent Bünyamin Büsra Büşra Cafer Cahide Cahit Canberk Caner Cansel Cansu Cansun Cansın Cavit Celadet ' +
  'Celal Celalettin Cemal Cemalettin Cemil Cemile Cenap Cengiz Cengizhan Cenk Cenker Ceren Cevat Cevdet ' +
  'Ceyda Ceyhun Ceyla Cezmi Cihangir Cihat Cüneyt Danyal David Davut Defne Delal Deren Didem Dila Dilan ' +
  'Dilara Dilaver Dilay Dilba Dilber Dilhan Dilruba Dilşad Dilşat Diğdem Doğukan Doğuş Dudu Ebrar Ebru ' +
  'Ebubekir Ece Ecem Ecrin Eda Edanur Edibe Ediz Efkan Ekrem Elanur Elif Elvan Elvin Emel Emine Emircan ' +
  'Emirhan Emrah Emre Emrullah Enes Enis Ensar Enver Eralp Eray Erbil Ercan Ercüment Erdal Erdin Erdinç ' +
  'Erdogan Erdoğan Ergun Ergül Ergün Erhan Erkan Erkin Erkut Erman Erol Ersan Ersel Ersin Ersoy Ertan ' +
  'Ertunç Ertuğrul Erva Erşan Esat Esin Esma Esmanur Esra Esther Etem Ethem Eymen Eyüp Ezgi Ezra Eşref ' +
  'Fadime Fahir Fahrettin Fahriye Faik Fakihe Faruk Fatima Fatin Fatma Fatmagül Fatoş Faysal Fazıl Fehime ' +
  'Fehmi Feleknas Feray Ferdi Ferhan Ferhat Feride Feridun Feriha Ferit Ferruh Feryal Ferzan Fethi ' +
  'Fethullah Fettah Fevzi Fevziye Feyyaz Feyza Feyzi Feyzullah Feza Figen Fikret Fikriye Firdevs Firuze ' +
  'Fitnat Fuat Funda Furkan Füsun Gamze Garo Gaye Gazanfer Gencay Giray Gizem Gupse Gökalp Gökay Gökberk ' +
  'Gökdeniz Gökhan Göksel Göktuğ Gökçe Gökçen Gülay Gülbahar Gülben Gülberk Gülbin Gülcan Gülden Gülderen ' +
  'Gülenay Gülender Gülfem Gülgün Gülistan Gülizar Gülkız Gülnaz Gülriz Gülru Gülse Gülsel Gülsen Gülser ' +
  'Gülseren Gülsin Gülsüm Gülsün Gültan Gültekin Gülten Gülçin Gülümser Gülüstan Gülşah Gülşen Günseli ' +
  'Günsu Güray Gürcan Gürhan Gürkan Gürol Güzide Güzin Gıyasettin Habib Habibe Hacer Hadi Hafize Hakan ' +
  'Haldun Halet Halide Halil Halime Halit Haluk Hamdi Hamdullah Hamide Hamit Hamiye Hamiyet Hamza Handan ' +
  'Hande Hanife Hanifi Hanna Hanzade Harun Hasan Hasip Hatice Hatı Havva Haydar Hayrettin Hayri Hayriye ' +
  'Hayrullah Hayrünnisa Hazal Hazım Haşim Helga Helin Hermine Hilda Hilmi Hilâl Hulki Hulûsi Huriye Hüda ' +
  'Hülya Hümeyra Hüsamettin Hüseyin Hüsnü Hüsrev Hıdır Ilayda Ilda Irem Irfan Iris Irma Ishak Ismail ' +
  'Işılay Işınsu Jale Janet Jennifer Jessica Julia Jülide Kaan Kadir Kadriye Kamil Kamran Kamuran Kayhan ' +
  'Kayra Kazım Kağan Kemal Kemalettin Kemali Kenan Kerem Keriman Kevser Kezban Koray Korhan Kubilay Kutay ' +
  'Kâzım Köksal Kübra Kürşad Kürşat Kıvanç Laurence Leman Lerzan Levent Leyla Lisa Lokman Lynne Lütfi ' +
  'Lütfiye Lütfü Macit Mahir Mahmud Mahmut Mahpeyker Maide Makbule Maksut Mazhar Mebrure Mediha Mehdi ' +
  'Mehlika Mehmed Mehmet Mehtap Melahat Melda Melih Meliha Melik Melike Melina Melis Melisa Melissa Melodi ' +
  'Meltem Memduh Memet Meral Mergül Merih Mertcan Merve Meryem Mesut Mete Metehan Mevlüde Mevlüt Mihriban ' +
  'Mihrimah Mikail Miray Miraç Miriam Misbah Mithat Mizgin Mualla Muammer Muazzez Mucip Muhittin Muhlis ' +
  'Muhsin Mukadder Murat Musa Mustafa Muzaffer Mübeccel Müfide Müfit Müge Müjdat Mükerrem Mümine Münevver ' +
  'Münir Münire Mürsel Müzeyyen Nabi Naci Naciye Nadija Nadire Nafiz Nagehan Nahit Naim Naime Nakiye Nalan ' +
  'Nalin Namık Nasuhi Natalia Nazan Nazif Nazife Nazim Nazlı Nazlıcan Nazmi Nazmiye Naşide Naşit Nebahat ' +
  'Necat Necati Necdet Necip Necla Necmettin Necmi Nedim Nedime Nefise Nejat Nejdet Neriman Nermin Nesibe ' +
  'Neslihan Neslişah Nesrin Nevin Nevra Nevzat Nezahat Nezih Nezihe Nezir Neşe Neşet Nida Nigar Nihad ' +
  'Nihal Nihan Nihat Nikola Nilay Nilgün Ninja Niyazi Nizamettin Numan Nural Nuran Nuray Nurdan Nureddin ' +
  'Nurettin Nurgül Nurhan Nurhayat Nuri Nuriye Nursel Nursen Nurten Nurullah Nurşen Nusret Nusrettin Nüket ' +
  'Nükhet Nüzhet Ogün Okan Oktay Olcay Olivia Onurcan Orhan Orkan Orkun Orçun Osman Oya Oylum Oğulcan Oğuz ' +
  'Oğuzcan Oğuzhan Pakize Pelin Pemra Perihan Pertev Pervin Piraye Polen Pınar Rabia Radiye Rafet Ragıp ' +
  'Rahime Rahmi Rahşan Raif Ramiz Rasih Rasim Rauf Ravza Raşit Recai Refet Refik Refika Reha Remide Remzi ' +
  'Remziye Rengin Resmiye Resul Reşat Rifat Rojda Rose Ruhi Ruhsar Ruken Rukiye Rumeysa Ruşen Rümeysa ' +
  'Rüştü Rıdvan Rıfat Rıfkı Sabahat Sabahattin Sabiha Sabina Sabire Sabri Sabriye Sadettin Sadi Sadri ' +
  'Sadullah Saffet Safiye Sahir Saide Saim Saime Saip Sait Sakıp Salih Saliha Salihe Salim Samet Sami ' +
  'Samih Samim Samira Samiye Sandra Sanem Sara Sariye Sarkis Sarp Sebahat Sebahattin Seda Sedat Seden ' +
  'Seher Selahattin Selami Selcan Selda Selen Selim Selin Selina Selma Selman Selmin Semahat Semavi Semih ' +
  'Semiha Semiramis Semra Senay Sencer Senem Seniha Seray Sercan Serdar Seren Serenay Sergen Serhan Serhat ' +
  'Serkan Sermin Serpil Serra Sertan Sertaç Setenay Seval Sevcan Sevil Sevilay Sevim Sevin Seyfettin Seyfi ' +
  'Seyit Sezai Sezen Sezin Shirley Sibel Simay Sinan Sinem Soley Solmaz Soner Songül Sonja Suat Sude Suna ' +
  'Sunay Suphi Suzan Süheyl Süheyla Süheylâ Süleyman Sümeyra Sümeyye Süreyya Sıddık Sıdıka Sıtkı Tacettin ' +
  'Taha Tahsin Talat Talha Tamer Tanem Taner Tanju Tansel Tansu Tarik Tarkan Tarık Tayfun Tayfur Taylan ' +
  'Tayyar Teoman Tevfik Tezcan Tezer Tijen Tilbe Timurçin Timuçin Tolga Tolgahan Tolgay Tolunay Tomris ' +
  'Tuana Tuba Tugay Tugce Tunahan Tunay Tuncay Tuncer Turgay Turgut Turhan Tuvana Tuğba Tuğrul Tuğçe Tülay ' +
  'Tülin Tümay Türkan Türkay Ulvi Ulviye Utku Uğur Uğurcan Vahdet Vahide Vasfi Vasıf Vecdi Vedat Vehbi ' +
  'Veli Veysel Veysi Victoria Vildan Volkan Vural Yakup Yasemin Yasin Yasir Yasmin Yağız Yekaterina Yelda ' +
  'Yeliz Yenal Yeşim Yiğit Yiğitcan Yiğithan Yuksel Yunus Yurdanur Yurdusev Yusuf Yıldıray Zahide Zehra ' +
  'Zekai Zekeriya Zeki Zekiye Zelal Zeliha Zeynel Zeynep Zeyyat Zilan Ziya Zuhal Zübeyde Zühal Zühtü ' +
  'Züleyha Zülfiye Zülfü Çağatay Çağla Çağıl Çetiner Çiler Çiğdem Ömer Ömürcan Özay Özer Özgecan Özgen ' +
  'Özgül Özhan Özker Özlem Öznur Ülker Ümmiye Ümmü Ümmügülsüm Ümmühan Ümran İbrahim İclal İdil İdris İkra ' +
  'İlay İlayda İlhami İlhan İlkan İlkay İlker İlknur İlksen İlmiye İlyas İmren İncilay İrem İrfan İris ' +
  'İshak İskender İsmail İsmet İzel İzzet İzzettin Şadan Şadi Şahabettin Şahan Şahika Şakir Şamil Şaziye ' +
  'Şebnem Şefik Şefika Şehrazat Şekibe Şekip Şemsettin Şemsi Şenay Şenel Şener Şengül Şerafettin Şerife ' +
  'Şermin Şevin Şevket Şevki Şevval Şeyda Şeyhmus Şeyma Şinasi Şule Şükran Şükriye Şükrü Şüküfe';
/** Also a word, a place, a month or a frequent surname: a name only next to a sign of one. */
const CIFT =
  'Ada Adalet Adem Adil Afet Akın Alaattin Alev Alim Alp Altan Altay Altun Ani Aras Arife Armağan Arslan ' +
  'Asil Aslan Asya Asım Ata Atalay Atay Ateş Atıf Ava Ayda Aydemir Aydoğan Aydın Ayça Azad Azat Aziz Aşkın ' +
  'Baha Bahadır Bahar Bahri Baki Bala Baran Barış Batu Bayram Başak Başar Berat Berrak Bilge Bilgin Billur ' +
  'Bora Boran Bozkurt Buket Bulut Burhan Burçak Can Canan Candan Cebrail Celil Cem Cemre Cevher Ceyhan ' +
  'Ceylan Cihan Coşkun Cuma Cumhur Damla Demet Demir Deniz Derin Dersim Derviş Derya Devlet Devran Devrim ' +
  'Dicle Didar Dilek Dirayet Diyar Dolunay Doğa Doğan Doğu Durdu Durmuş Dursun Duru Duygu Dünya Düzgün ' +
  'Edip Efe Ege Egemen Ekim Ekin Ela Elçin Emin Emir Ender Engin Erdem Erdi Eren Ergin Erin Esen Eser Evin ' +
  'Evren Evrim Eylem Eylül Ezel Fahri Fatih Fazlı Fethiye Fidan Fikri Filiz Fulya Fırat Galip Gazi Göksu ' +
  'Gönül Görkem Gözde Gül Gülen Güler Güllü Günay Günce Gündüz Güner Güney Güneş Güngör Gürsel Güven ' +
  'Güvenç Hacı Hafız Hakkı Haktan Hale Halim Halis Hami Harika Hasret Hatun Hayat Hayati Hazar Hicran ' +
  'Hicri Hidayet Hikmet Hilal Himmet Hüner Hürriyet Ilgın Irmak Isak Işık Işıl Işın Kader Kadri Kahraman ' +
  'Kamer Kardelen Karen Karin Kasım Kaya Keklik Kerim Konca Kudret Kurtuluş Kutlu Kıvılcım Kıymet Lale ' +
  'Lara Latife Laura Lena Malik Mansur Maya Mazlum Medeni Medine Melek Menderes Menekşe Mercan Meriç Mert ' +
  'Metin Mina Mine Muhammed Muhammet Muharrem Muhtar Muhterem Mukaddes Mücahit Müjde Mümtaz Müslüm Mısra ' +
  'Nadide Nadir Narin Naz Nazım Nedret Nehir Neva Nezaket Nil Nilüfer Nimet Nina Nisa Nora Nuh Nur Onur ' +
  'Oral Orkide Ozan Pamuk Parla Polat Poyraz Rahman Ramazan Rana Recep Reyhan Reşit Riza Rona Rüya Rıza ' +
  'Saadet Sabit Sadık Safa Said Saniye Sare Savaş Sedef Sefer Selva Selçuk Sema Sena Sera Serap Server ' +
  'Servet Sevda Sevgi Sevinç Seyhan Sezer Sezgin Seçkin Simge Sina Sine Sudi Suha Sultan Sönmez Süha Sıla ' +
  'Sırrı Talip Taşkın Tekin Temel Timur Toprak Tufan Tuna Tunç Turan Tutku Türker Ufuk Ulaş Umut Uygar ' +
  'Vahap Vahit Vefa Vuslat Yahya Yalçın Yaman Yaprak Yaren Yavuz Yağmur Yaşam Yaşar Yekta Yener Yeter ' +
  'Yonca Yücel Yıldırım Yıldız Yılmaz Zafer Zemzem Zihni Zümrüt Çağan Çağdaş Çağlar Çağlayan Çağrı Çelik ' +
  'Çetin Çiçek Çınar Ömür Önder Öner Öykü Özcan Özden Özge Özgü Özgün Özgür Özkan Öztürk Ülke Ülkü Ümit ' +
  'Ünal Üstün İffet İhsan İkbal İlke İlkin İlter İmam İmran İnci İpek İsa İslam Şaban Şafak Şahin Şenol ' +
  'Şeref Şerif Şiir Şirin';

const kume = (s: string): ReadonlySet<string> =>
  new Set(s.split(' ').map((x) => x.toLocaleLowerCase('tr-TR')));
/** The ones in NET that are frequent surnames as well, chosen by hand: alone in front of a year they cite an author. */
const SOYADI =
  'Akif Aksel Alpay Alper Alptekin Andaç Aygün Ayhan Aykut Aytaç Aytekin Ayvaz Barlas Batur Berk Bircan Birol Cengiz ' +
  'Çetiner Ercan Erdal Erdinç Erdoğan Ergun Ergül Ergün Erkan Erkin Erkut Erman Erol Ersan Ersoy Ertan Ertuğrul Gencay ' +
  'Gökalp Gökay Gökçe Gökçen Göksel Gültekin Güray Gürkan Gürol Kayhan Köksal Kutay Kıvanç Oktay Olcay Orhan Oğuz Özay ' +
  'Özer Özgen Özhan Özker Sarp Sevim Sezen Soner Şenel Şener Tamer Tanju Tansel Taylan Tezcan Tezer Timuçin Tolunay ' +
  'Tugay Tunay Tuncay Tuncer Turgay Turgut Turhan Tuğrul Türkan Türkay Uğur Vural Yağız Yiğit Yurdusev';
export const ADLAR = kume(NET);
export const SOYADI_DA = kume(SOYADI);
export const CIFT_ANLAMLI = kume(CIFT);
