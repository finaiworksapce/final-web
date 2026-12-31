export interface AcademyTopic {
  id: string;
  slug: string;
  weekNumber: number;
  title: string;
  shortTitle: string;
  status: 'active' | 'locked';
  description: string;
  readTime: string;
}

export interface UnitConfig {
  id: string;
  unitNumber: number;
  title: string;
  subtitle: string;
  topics: AcademyTopic[];
}

export const UNIT_1_CONFIG: UnitConfig = {
  id: 'unit-1',
  unitNumber: 1,
  title: 'Kişisel Finans ve Yatırıma Niye İhtiyaç Vardır?',
  subtitle: 'Kendi bütçenizi yönetme, enflasyona karşı korunma ve sermaye biriktirme temelleri.',
  topics: [
    {
      id: '1-1',
      slug: 'gelir-ve-gider-yonetimi',
      weekNumber: 1,
      title: 'Gelir ve Gider Yönetimi: Kendi Nakit Akışının Farkına Varmak',
      shortTitle: 'Gelir ve Gider Yönetimi',
      status: 'active',
      description: 'Zenginlik ne kadar kazandığınla değil; ay bittiğinde masada ne bırakabildiğinle başlar.',
      readTime: '3 dk okuma + Kişisel Analiz',
    },
    {
      id: '1-2',
      slug: 'tasarruf-nedir-ve-nasil-yapilir',
      weekNumber: 2,
      title: 'Tasarruf Nedir ve Nasıl Yapılır?',
      shortTitle: 'Tasarruf Nedir ve Nasıl Yapılır?',
      status: 'active',
      description: 'Cimrilik değil, cüzdandaki görünmeyen kaçakları tespit etme bilinci.',
      readTime: '3 dk okuma + Tasarruf Masası',
    },
    {
      id: '1-3',
      slug: 'butce-kurali-50-30-20',
      weekNumber: 3,
      title: 'Bütçe Kuralı (50/30/20): Geliri Rasyonel Dağıtmak',
      shortTitle: 'Bütçe Kuralı (50/30/20)',
      status: 'active',
      description: 'Paraya nereye gittiğini ay sonunda sormak yerine, maaş yattığı gün her liraya net bir görev verme sistemi.',
      readTime: '3 dk okuma + Bütçe Denge Masası',
    },
    {
      id: '1-4',
      slug: 'borcluluk-nedir-kotu-borc-iyi-borc',
      weekNumber: 4,
      title: 'Borçluluk Nedir? Kötü Borç ile İyi Borç Ayrımı',
      shortTitle: 'Kötü Borç ile İyi Borç Ayrımı',
      status: 'active',
      description: 'Tüketen borç köleleştirir, üreten borç kaldıraç yaratır.',
      readTime: '3 dk okuma + Borç Stüdyosu',
    },
    {
      id: '1-5',
      slug: 'acil-durum-fonu-nedir',
      weekNumber: 5,
      title: 'Acil Durum Fonu (Güvenlik Yastığı): Yatırımdan Önceki İlk Zırh',
      shortTitle: 'Acil Durum Fonu (Güvenlik Yastığı)',
      status: 'active',
      description: 'Kriz anında yatırımını zararına satmamak ve yeniden borca düşmemek için gereken nakit güvencesi.',
      readTime: '3 dk okuma + Acil Fon Planlayıcı',
    },
    {
      id: '1-6',
      slug: 'enflasyon-nedir-satin-alma-gucu',
      weekNumber: 6,
      title: 'Enflasyon Nedir? Satın Alma Gücü ve Paranın Sessizce Erimesi',
      shortTitle: 'Enflasyon ve Satın Alma Gücü',
      status: 'active',
      description: 'Ekrandaki rakam büyürken alım gücünün nasıl eriyebildiğini ve kendi kişisel enflasyon eşiğini görmek.',
      readTime: '3 dk okuma + Gerçeklik Testi',
    },
    {
      id: '1-7',
      slug: 'paranin-zaman-degeri-ve-firsat-maliyeti',
      weekNumber: 7,
      title: 'Paranın Zaman Değeri ve Fırsat Maliyeti',
      shortTitle: 'Zaman Değeri ve Fırsat Maliyeti',
      status: 'locked',
      description: 'Bugün harcanan küçük paraların gelecekteki bileşik bedeli.',
      readTime: 'Hafta 7',
    },
    {
      id: '1-8',
      slug: 'neden-yatirim-yapmaliyim',
      weekNumber: 8,
      title: 'Neden Yatırım Yapmalıyım? (Tasarruftan Yatırıma Geçiş)',
      shortTitle: 'Neden Yatırım Yapmalıyım?',
      status: 'locked',
      description: 'Parayı sadece saklamak yerine üreten işletmelere ortak etmek.',
      readTime: 'Hafta 8',
    },
    {
      id: '1-9',
      slug: 'yatirim-nedir-nasil-yapilir',
      weekNumber: 9,
      title: 'Yatırım Nedir, Nasıl Yapılır? (Varlık Edinme Mantığı)',
      shortTitle: 'Yatırım Nedir ve Nasıl Yapılır?',
      status: 'locked',
      description: 'Fiyat tahmini yapmak ile varlığın nakit üretimine ortak olmak arasındaki fark.',
      readTime: 'Hafta 9',
    },
    {
      id: '1-10',
      slug: 'bilesik-getirinin-carpan-gucu',
      weekNumber: 10,
      title: 'Bileşik Getirinin Çarpan Gücü: Zaman ve Kartopu Etkisi',
      shortTitle: 'Bileşik Getirinin Çarpan Gücü',
      status: 'locked',
      description: 'Zamanın sermayeyi nasıl katladığını ve erken başlamanın gücünü kanıtlamak.',
      readTime: 'Hafta 10',
    },
    {
      id: '1-11',
      slug: 'pasif-gelir-nedir-finansal-bagimsizlik',
      weekNumber: 11,
      title: 'Pasif Gelir Nedir? Pasif Gelir Kaynakları ve Finansal Bağımsızlık',
      shortTitle: 'Pasif Gelir ve Finansal Bağımsızlık',
      status: 'locked',
      description: 'Varlık getirilerinin temel yaşam masraflarını karşıladığı özgürlük eşiği.',
      readTime: 'Hafta 11',
    },
    {
      id: '1-12',
      slug: 'resesyon-ve-ekonomik-krizler-nedir',
      weekNumber: 12,
      title: 'Resesyon ve Ekonomik Krizler Nedir? Fırtınalarda Ayakta Kalmak',
      shortTitle: 'Resesyon ve Ekonomik Krizler',
      status: 'locked',
      description: 'Durgunluk dönemlerinde güçlü şirketleri ve sermaye transferini okuma sanatı.',
      readTime: 'Hafta 12',
    },
  ],
};

export interface LessonBlock {
  id: string;
  title: string;
  paragraphs: string[];
}

export interface HighlightBullet {
  prefix: string;
  text: string;
}

export interface LessonContent {
  id: string;
  title: string;
  readTime: string;
  actionButtonText: string;
  blocks?: LessonBlock[];
  paragraphs?: string[];
  bulletQuestions?: string[];
  highlightBullets?: HighlightBullet[];
  highlightInsertAfterIndex?: number;
}

export const getLesson1Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-1',
    title: 'Gelir ve Gider Yönetimi: Kendi Nakit Akışının Farkına Varmak',
    readTime: '3 dk okuma + Kişisel Analiz',
    actionButtonText: 'Anlatımı Okudum, Nakit Akışımla Yüzleşmek İstiyorum',
    paragraphs: [
      `Finans dünyasına adım atarken cebe koymamız gereken ilk altın kural şudur ${name}: Çok para kazanmak, otomatik olarak zengin olmak anlamına gelmez. Çünkü ne kadar kazanırsan kazan, giden parayı kontrol edemiyorsan ay sonunda elinde koca bir sıfırla kalırsın. Pek çok insan gelirini artırdığı anda aynı hızla harcamalarını da artırarak bitmek bilmeyen bir tüketim döngüsüne hapsolur. Oysa gerçek varlık, kazandığın rakamın büyüklüğünde değil; o paranın ne kadarını koruyup geleceğe taşıyabildiğinde saklıdır. FinAi Workspace ekibi olarak biz senin finansal gücünü ne kadar ciro yaptığınla değil, ay bittiğinde masada ne kadar net para bırakabildiğinle ölçeceğiz.`,
      `İlk kuralı cebimize koyduysak, şimdi resmin kalbine, yani nakit akışının çalışma mantığına odaklanalım. Gelirini evine temiz su taşıyan ana musluk, harcamalarını ise bu suyun biriktiği teknenin altındaki irili ufaklı delikler gibi düşünebilirsin. Deliklerin nerede olduğunu bilmezsen, musluğu sonuna kadar açsan bile teknenin su almasını ve batmasını engelleyemezsin. Genellikle bütçemizi sarsan şeyler tek seferlik büyük harcamalar değil; fark etmeden her gün tekrarladığımız küçük sızıntılardır. Bir delik ne kadar küçük görünürse görünsün, zamanla koca bir gemiyi batıracak kadar su biriktirebilir.`,
      `Tam da bu yüzden, bu metinleri bitirdiğinde kendi teknendeki kaçakları tek tek fark etmeni sağlayacak interaktif bir uygulama yapacağız; bu sayede paranın nereye sızdığını ilk kez kendi gözlerinle göreceksin. Teknedeki delikleri kapatmanın ilk adımı ise, bu sayılarla dürüstçe yüzleşme cesaretini göstermektir ${name}. Burada kimse seni harcamaların yüzünden yargılamayacak; kira ödüyorsan yazacak, ödemiyorsan alanı boş bırakacak veya küçük keyif harcamaların varsa onları da dürüstçe masaya koyacaksın.`,
      `Finansal kontrol, harcamaktan korkmak veya kendini her şeyden mahrum bırakmak değil; her liranın nereye gittiğini bilerek bilinçli tercih yapmaktır. Nereye gittiğini bilmediğin bir parayı yönetemez ve asla yatırıma dönüştüremezsin. Birazdan yapacağımız çalışmada amacımız hayat standardını kısıtlamak değil; kazandığın paranın tam olarak nereye aktığını fark ederek kontrolü ilk kez gerçekten eline almanı sağlamaktır.`,
      `Bütün bu resmi netleştirdikten sonra, şimdi işin en heyecan verici tarafına, yani geleceğini inşa edeceğimiz adıma geçiyoruz. Zorunlu tüm giderlerin çıktıktan sonra elinde kalan her bir liraya FinAi Workspace ekibi olarak biz 'serbest nakit' deriz. Bu kalan para, ilerleyen haftalarda şirketlere ortak edeceğimiz ve senin yerine gece gündüz çalıştıracağımız tohum sermayendir.`,
      `Bugün masada bırakabildiğin her serbest nakit, gelecekte senin için çalışan ve sana zaman kazandıran sessiz birer çalışana dönüşecektir. Ne kadar küçük başlarsan başla, bu tohum doğru sulandığında finansal bağımsızlığının en sağlam kalesini oluşturur. Şimdi aşağıdaki masaya geçelim ve kendi gerçek sayılarını girerek bu tohumun büyüklüğünü birlikte keşfedelim.`
    ],
  };
};

export const getLesson2Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-2',
    title: 'Tasarruf Nedir ve Nasıl Yapılır?',
    readTime: '3 dk okuma + Tasarruf Masası',
    actionButtonText: 'Anlatımı Okudum, Harcama Pazarlığına Başlamak İstiyorum',
    paragraphs: [
      `Tasarruf kelimesi çoğu insanın zihninde yoksunluk, kendini her şeyden mahrum bırakma veya cimrilik gibi soğuk çağrışımlar yapar ${name}. Oysa FinAi Workspace ekibi olarak biz tasarrufu bir kısıtlama değil; tam aksine finansal bağımsızlığa giden yoldaki ilk stratejik savunma hattı olarak görürüz. Tasarruf hayat standardınızı acımasızca kısmak değildir; kazandığınız parayı değer üretmeyen sızıntılara saçmayı bırakıp, kendi geleceğinizi ve zamanınızı satın alma gücüdür.`,
      `Hatırlarsan geçen hafta çıkardığımız FinAi Analiz Raporu'nda, eline geçen paranın ne kadarını masada bırakabildiğini ve harcamalarının ana omurgasını birlikte incelemiştik. O raporda özellikle kira gibi temel barınma giderlerinin hemen ardında yer alan market, mutfak ve günlük yaşam harcamalarının bütçendeki ağırlığına dikkat çekmiştik. Bir tekneyi batıran şey genellikle dev dalgalar değil; gövdede fark edilmeden su alan küçük çatlaklardır. Kira gibi temel bir sabit gideri bugünden yarına kısmak hayat standardını zedeleyebilir ve gerçekçi bir hedef de değildir. Ancak market alışverişinde veya günlük tüketimlerde hayat kalitenden hiç ödün vermeden tasarruf yapıp yapamayacağını birazdan seninle birlikte birer iş ortağı gibi kontrol edeceğiz. Az sonra geçeceğimiz interaktif masada, seninle adeta karşılıklı oturup harcama kalemlerini tek tek masaya yatıracak; hangisini ne kadar optimize edebileceğimizi birlikte konuşup pazarlığını yapacağız.`,
      `Bu sızıntıları hayat kalitenizi düşürmeden durdurmanın yolu, harcamalarınıza rasyonel bir süzgeç koyma alışkanlığı kazanmaktır. Bir ödeme yapmadan önce durup kendinize şu iki kritik soruyu sormak bile bakış açınızı kökten değiştirecektir:`,
      `Masada bıraktığınız ve sızıntılardan kurtardığınız miktar ilk başta ne kadar küçük görünürse görünsün, asla küçümsenmeyecek bir tohumdur. Kestiğiniz her lüzumsuz harcama; borsada üreten, ihracat yapan ve kâr payı dağıtan köklü şirketlere ortak olabilmeniz için cebinizde taze bir paya, yeni bir ortaklık imkânına dönüşür. Bugün tüketimi bilinçle yönetip masada tuttuğunuz her sermaye parçası, yarın size en değerli varlığınızı, yani özgürlüğünüzü geri verecektir.`,
      `Şimdi bu bilinci geçen haftaki kendi sayıların üzerinde test etme zamanı. Birazdan geçeceğimiz karar masasında, 1. haftada belirlediğin kendi gerçek harcama kalemlerin doğrudan karşına gelecek. Her harcama kalemini seninle tek tek ele alacak, nerede ne kadar tasarruf üretebileceğimizi konuşarak ay sonunda masada kalan serbest nakdini nasıl büyütebildiğini canlı olarak göreceğiz.`,
    ],
    bulletQuestions: [
      '"Bu gerçekten hayatımı kolaylaştıran vazgeçilmez bir ihtiyaç mı, yoksa anlık bir dürtüyle satın aldığım geçici bir heves mi?"',
      '"Bugün bu harcamayı yapmazsam, 72 saat sonra hayatımda gerçekten herhangi bir eksiklik hissedecek miyim?"',
    ],
    blocks: undefined, // 2. haftada numaralı kutular yerine akıcı paragraflar kullanıyoruz
  };
};

export const getLesson3Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-3',
    title: 'Bütçe Kuralı (50/30/20): Geliri Rasyonel Dağıtmak',
    readTime: '3 dk okuma + Bütçe Denge Masası',
    actionButtonText: 'Anlatımı Okudum, Kendi 50/30/20 Dengemi Kurmak İstiyorum',
    paragraphs: [
      `Bütçe kelimesini duyduğunda çoğu insanın gözünde kuruşu kuruşuna fiş biriktirilen sıkıcı tablolar ya da elini kolunu bağlayan katı harcama yasakları canlanır ${name}. FinAi Workspace ekibi olarak biz bütçeyi hayat enerjini kısıtlayan bir kafes gibi görmüyoruz. Gerçek bütçe yönetimi, ay bittiğinde boşalan hesaba bakıp "Bu para nereye gitti?" diye şaşırmak yerine, gelir hesaba yattığı ilk gün her bir liraya hangi cephede görev yapacağını önceden söylemektir.`,
      `Hatırlarsan ilk hafta teknendeki su sızıntılarını şeffafça masaya yatırmış, geçen hafta ise karşılıklı oturup temel yaşam konforuna dokunmadan harcamalarında tek tek pazarlık yapmıştık. O masadan her ay cebinde kalan taze bir serbest nakit üreterek kalktın. Ancak finans dünyasında yazılı olmayan çok sert bir kural vardır: Görev verilmemiş boşta duran para, ay ortasında çıkan ilk sosyal planla veya anlık bir alışveriş hevesiyle tekrar tüketime sızar. Geçen hafta kurtardığın o tohum sermayeyi korumanın yolu, gelir musluğundan akan suyu en baştan üç net havuza yönlendiren 50/30/20 kuralını kurmaktır:`,
      `Şimdi seninle bir iş ortağı dürüstlüğüyle konuşalım ${name}: Kitaplardaki bu %50 / %30 / %20 oranı, rehber bir pusuladır ama taş üzerine kazınmış değişmez bir kanun değildir. Özellikle büyükşehir kiraları ve temel gıda maliyetleri düşünüldüğünde, zorunlu ihtiyaçlarının toplam gelirinin %60'ına hatta %65'ine ulaşması son derece anlaşılır bir tablodur. Böyle bir tabloyla karşılaştığında moral bozmak ya da bütçe yapmaktan vazgeçmek yerine terazinin kefelerini kendi gerçeğine göre yeniden ayarlayacağız. Zorunlu ihtiyaçların %60 ise, istek havuzunu geçici olarak %20'ye çekip %20'lik yatırım tohumunu yine koruyabilir (60/20/20) veya zamanla gelir musluğunu büyütene kadar kademeli bir geçiş hedefi koyabilirsin.`,
      `Bugün masada kuracağın denge, önümüzdeki haftaların da ana omurgasını oluşturacak. Birazdan netleştireceğin Zorunlu İhtiyaç Tabanın, ilerleyen haftalarda hesaplayacağımız Acil Durum Fonu zırhının tam ölçüsü olacak; her ay kilitlediğin Yatırım Payın ise bileşik getiri simülasyonlarında ve şirket ortaklıklarında kullanacağımız düzenli sermaye yakıtına dönüşecek. Kısacası bugün rasgele harcama dönemini kapatıp, kendi finansal sisteminin kurallarını yazıyorsun.`,
      `Şimdi aşağıdaki 50/30/20 Dinamik Bütçe Denge Masası'na geçelim ortak. Geçen hafta el sıkıştığımız güncel harcamaların masada seni hazır bekliyor; önce kalemlerinin doğru havuzda olup olmadığını birlikte kontrol edelim, mevcut dağılımının röntgenini çekelim ve senin hayatına tam oturan bütçe kuralını birlikte kilitleyelim.`,
    ],
    highlightInsertAfterIndex: 2,
    highlightBullets: [
      {
        prefix: '%50 Zorunlu İhtiyaçlar Havuzu:',
        text: 'Kira, faturalar, mutfak alışverişi, ulaşım ve sözleşmeli ödemeler gibi temel yaşam sığınağını ayakta tutan giderlerin.',
      },
      {
        prefix: '%30 Kişisel İstekler Havuzu:',
        text: 'Dışarıda yemek, sosyal yaşam, hobiler, abonelikler ve sana nefes aldıran, hayat kaliteni besleyen esnek harcamaların.',
      },
      {
        prefix: '%20 Yatırım ve Gelecek Sermayesi Havuzu:',
        text: 'Önce güvenlik zırhını örecek, ardından borsada değer üreten şirketlere ortak olup senin yerine gece gündüz çalışacak sessiz çalışanların.',
      },
    ],
    blocks: undefined,
  };
};

export const getLesson4Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-4',
    title: 'Borçluluk Nedir? Kötü Borç ile İyi Borç Ayrımı',
    readTime: '3 dk okuma + Borç Stüdyosu',
    actionButtonText: 'Anlatımı Okudum, FinAi Borç Stüdyosuna Geçmek İstiyorum',
    paragraphs: [
      `İlk üç haftada gelirini ve giderlerini netleştirdik, gereksiz harcamaları ayıkladık ve 50/30/20 kuralıyla her ay düzenli bir yatırım payı ayırdık ${name}. Bu hafta ise kişisel finansın en çok yanlış anlaşılan konusuna geçiyoruz: Borç. Çoğu kişi bir borcu yalnızca aylık taksitine veya faiz oranına bakarak değerlendirir. Oysa iyi borç ile kötü borç arasındaki asıl fark, borç bittiğinde sana saf kayıp mı yoksa net kazanç mı bıraktığıdır — ve bu sonucu hem borca girme niyetin hem de alınan varlığın doğurduğu sürekli giderler belirler.`,
      `ABD Sermaye Piyasası Kurulu’nun (SEC) Net Servet yaklaşımında bir varlığın kazanç üretmesinin iki şartı vardır: Düzenli gelir getirmesi ya da zamanla değer kazanması. Gelir üretmeyen, üstüne her ay yakıt, bakım, sigorta ve vergi gibi sürekli gider çıkaran bir araba kredisi — özellikle mevcut işini gören bir aracın varken sırf model yükseltmek veya ikinci bir araba almak için giriliyorsa — faiz oranı makul görünse bile vade sonunda saf kayıptır. Üstelik Türkiye’de bireysel kredi ve kredi kartı faizlerinin üzerine %15 KKDF ve %15 BSMV eklendiği için gerçek maliyet bankanın açıkladığı oranın tam 1,30 katına çıkar (Türkiye Bankalar Birliği verileri). Çoğu kişinin bilmediği bir diğer gerçek ise amortisman düzenidir: Eşit taksitli kredilerde ilk aylarda ödediğin paranın çok büyük bölümü anaparaya değil faiz ve vergiye gider; bu yüzden krediyi son aylarda erken kapatmak neredeyse hiç faiz kazandırmaz. Bu mekanizmalar ışığında borçları vade sonu etkisine göre üçe ayırıyoruz:`,
      `Peki her taksit kötü müdür? Hayır. Türkiye Bankalar Birliği kaynaklarında kredi kartının "kısa vadeli faizsiz kredi işlevi" olarak tanımlanan ve Lusardi & Tufano’nun borç okuryazarlığı araştırmasında (paranın zaman değeri testi) finansal okuryazar yatırımcıyı diğerlerinden ayıran çok pratik bir alan vardır: Peşin ödeme yerine vade farksız taksit kullanıp elindeki nakdi likit bir finansal enstrümanda (mevduat veya para piyasası fonu gibi) değerlendirmek. Satıcı sana yeterli bir peşin indirim sunmuyorsa, parayı tek seferde kasadan çıkarmak yerine vade farksız taksite bölüp kalan bakiyeyi her ay getiri sağlayacak şekilde tutmak cebinde net kazanç bırakır. Tek şart, o nakdin gerçekten elinde olması ve başka harcamalara dağılmamasıdır.`,
      `Öte yandan hâlihazırda yüksek faizli kredi kartı veya tüketici borcun varsa, ilk hedef bu kaybı durdurmaktır. SEC’nin en temel kuralı burada nettir: Yüksek faizli bir borcu kapatmak, neredeyse hiçbir yatırım aracının risksiz sunamayacağı kesin bir getiridir. Ayrıca "nasıl olsa kazandırır" diyerek kredi çekip borsaya girmek de SEC’nin özellikle uyardığı bir tuzaktır; çünkü piyasa düştüğünde yatırımın erirken bankanın sabit taksiti aynen devam eder. Aktif borçtan çıkarken kullanabileceğin iki kanıtlanmış yöntem vardır: Matematiksel olarak en yüksek faizli borçtan başlayıp toplam faiz kaybını en aza indiren Çığ (Avalanche) yöntemi ve en küçük borcu önce kapatıp hızlı sonuç alarak devamlılık sağlayan Kartopu (Snowball) yöntemi.`,
      `Şimdi aşağıdaki 3 istasyonlu FinAi Borç Stüdyosu’na geçelim. Önce 1. İstasyonda alım niyeti, sürekli giderler (yakıt/bakım) ve amortisman şelalesiyle bir borcun vade sonunda kazanç mı saf kayıp mı ürettiğini canlı hesaplayacaksın. Ardından 2. İstasyonda gerçek bir ödeme ekranı (checkout) üzerinde "peşin indirim mi, vade farksız taksit + nakdi değerlendirme mi?" kararının kesin başabaş noktasını test edeceksin. Son istasyonda ise 5. Haftadaki Acil Durum Fonu hesabına doğrudan aktarılacak kendi canlı borç planını oluşturacaksın.`,
    ],
    highlightInsertAfterIndex: 2,
    highlightBullets: [
      {
        prefix: 'Kötü Borç (Saf Kayıp):',
        text: 'Tatil, kredi kartı asgari ödeme döngüsü veya gelir üretmeyen ve sürekli yakıt/bakım gideri çıkaran gereksiz araç yükseltmesi gibi vadesi bittiğinde elinde net zarar bırakan borçlardır.',
      },
      {
        prefix: 'Bilinçli Taksit / Arbitraj (Koşullu):',
        text: 'Elinde nakit varken vade farksız taksit yapıp kalan parayı finansal enstrümanda değerlendirmek net kazanç üretebilir; ancak nakdin yoksa ve taksitler üst üste binip yatırım payını yutuyorsa kayba döner.',
      },
      {
        prefix: 'İyi Borç (Net Kazanç):',
        text: 'Ödemeleri bittiğinde borç maliyetinden daha değerli bir varlık (ör. enflasyon altı sabit faizli konut) veya gelirini kalıcı olarak artıran bir beceri/iş ekipmanı bırakan ve bütçe sınırını aşmayan borçlardır.',
      },
    ],
    blocks: undefined,
  };
};

export const getLesson5Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-5',
    title: 'Acil Durum Fonu (Güvenlik Yastığı): Yatırımdan Önceki İlk Zırh',
    readTime: '3 dk okuma + Acil Fon Planlayıcı',
    actionButtonText: 'Anlatımı Okudum, Acil Durum Planımı Oluşturmak İstiyorum',
    paragraphs: [
      `İlk dört haftada gelirini ve giderlerini netleştirdik, gereksiz harcamaları ayıkladık, 50/30/20 kuralıyla aylık birikim payını belirledik ve borçlarını gerçek maliyetine göre planladık ${name}. Şimdi yatırıma başlamadan önce çoğu kişinin atladığı ama eksikliğinde tüm planı bozan kritik adıma geliyoruz: Acil durum fonu. Birçok kişi bunu sadece "kenarda biraz para bulunsun" alışkanlığı sanır. Oysa Lusardi, Schneider ve Tufano’nun hanehalkı kırılganlığı araştırması çok net bir tablo ortaya koyar: Hazır acil parası olmayan kişiler beklenmedik bir masrafla karşılaştığında hep aynı pahalı sırayla hareket etmek zorunda kalır — önce uzun vadeli yatırımlarını en kötü zamanda zararına satarlar, yetmezse yüksek faizli kredi kartına veya krediye başvururlar. Yani acil durum fonunun asıl görevi, kriz anında yatırımını en dip fiyattan satmak zorunda kalmamanı ve yeniden kötü borca düşmemeni sağlamaktır.`,
      `Burada en sık yapılan iki hata vardır. İlki, "herkesin 6 aylık gideri kadar acil fonu olmalı" kalıbını kendi hayatına uymadan uygulamaya çalışmaktır. Morgan Housel’ın da vurguladığı gibi herkesin gelir düzeni ve riski farklıdır: Aile desteği olan bir öğrenci, çift maaşlı bir çalışan ve tahsilatı aydan aya değişen bir serbest çalışanın ihtiyaç duyacağı süre aynı değildir. İkinci hata ise davranışsaldır. ABD Tüketici Finansal Koruma Bürosu’nun (CFPB) acil tasarruf araştırmasında iki temel engel öne çıkar: Acil para günlük harcama yaptığın vadesiz hesapla aynı yerde durduğunda farkında olmadan harcanır; öte yandan ilk günden "6 aylık dev bir tutar biriktireceğim" hedefi koymak göz korkuttuğu için başlamayı geciktirir. Bu yüzden en sağlıklı yöntem, acil fonu günlük hesabından ayırmak ve önce 1 aylık temel giderini tamamlayıp sonra kendi profiline uygun aya doğru adım adım büyütmektir.`,
      `Çoğu kişinin bilmediği ve pratikte en çok para kaybettiren nokta ise şudur: Acil durum fonunda "ne kadar biriktirdiğin" kadar "parayı nerede tuttuğun" da belirleyicidir. Türkiye Sermaye Piyasaları Birliği (TSPB) ve SPK’nın yatırım fonu kuralları ile günlük bankacılık pratiği birlikte okunduğunda karşımıza çok net bir fark çıkar. Parayı vadesiz hesapta tutarsan istediğin an çekersin ama beklerken sıfır getiri alırsın. 32 günlük vadeli hesaba koyarsan, vade dolmasına birkaç gün kala ani bir tamir veya sağlık masrafı çıktığında hesabı erken bozman gerekir ve o dönemin birikmiş faizinin neredeyse tamamı yanar. Altın veya hisse senedi fonunda tutarsan iki sorun birden yaşarsın: Satıştan sonra paranın hesabına geçmesi için 2–3 iş günü beklemen gerekir ve tam paraya sıkıştığın gün piyasa düşüşteyse elindeki para azalmış olur. Buna karşılık günlük kazandıran fonlar (para piyasası fonları), SPK kuralları gereği çok kısa vadeli ve düşük dalgalanmalı araçlardan oluşur; getiri her gün hesabına işler, iş günü içinde bozduğunda önceki günlerin kazancı yanmaz ve paran aynı gün eline geçer. Acil durum fonunun doğru çalışması için üç temel kuralı bilmen gerekir:`,
      `Unutma, acil durum fonu sadece "işten çıkarsam" ihtimali için değildir. Bir öğrenci için ders veya iş bilgisayarının hafta sonu bozulması, araç sahibi bir çalışan için ay sonunda çıkan büyük bir motor arızası, serbest çalışan bir iş sahibi için büyük bir müşteri ödemesinin 2 ay gecikmesi gerçek birer krizdir. Krizin adı kişiden kişiye değişir ama sonucu aynıdır: Hazır nakdin varsa o günü borçsuz ve yatırımına dokunmadan atlatırsın; yoksa aylarca emek vererek biriktirdiğin yatırımı zararına bozmak zorunda kalırsın.`,
      `Şimdi aşağıdaki 3 adımlı Acil Durum Fonu Planlayıcısına geçelim. Önce 1. adımda çalışma şeklini, gelir düzenini ve hane sorumluluğunu seçerek kendine özel ay hedefini göreceksin. 2. adımda önceki haftalardaki zorunlu giderin ve birikim gücünle acil fon hedefini ve aylık katkı hızını ayarlayacaksın. 3. adımda ise paranı koyacağın yeri seçip, önceki haftalardaki giderlerine ve profiline göre senin için hazırlanmış kriz senaryolarında 24 aylık zaman çubuğunu sürükleyerek acil fonunun ve yatırımının nasıl etkilendiğini canlı test edeceksin.`,
    ],
    highlightInsertAfterIndex: 3,
    highlightBullets: [
      {
        prefix: 'Doğru Park Yeri (Günlük Kazandıran Fon + Küçük Nakit):',
        text: 'Acil fonunun büyük bölümünü erken bozma cezası olmayan, iş günü içinde nakde dönen günlük kazandıran fonda (para piyasası fonu) tutmak; Cuma akşamı veya hafta sonu çıkabilecek acil ödemeler için de yaklaşık %15–20’sini ayrı bir vadesiz hesapta el altında bırakmak en dengeli yapıdır.',
      },
      {
        prefix: 'Yüksek Faizli Borç Varsa Sıra Kuralı (Hafta 4 Bağlantısı):',
        text: 'ABD Sermaye Piyasası Kurulu’nun (SEC) temel ilkesine göre yüksek faizli kredi kartı veya tüketici borcun varken büyük bir acil fon biriktirmek için aylarca borç faizi ödemek zarar yazar. Önce 1 aylık küçük bir acil fon kurup yüksek faizli borcu kapatmak, borç bitince fonu tam hedefine tamamlamak gerekir.',
      },
      {
        prefix: 'Fazla Nakit Sınırı (Hafta 6’ya Köprü):',
        text: 'Acil durum fonu seni korur ama ihtiyacın çok üzerinde parayı (örneğin 10–12 aylık zorunlu giderin üstünü) sürekli nakitte bekletmek enflasyon karşısında alım gücünü eritir. Hedefin dolduğu gün, her ay ayırdığın birikimin tamamı artık uzun vadeli yatırıma yönelmelidir.',
      },
    ],
    blocks: undefined,
  };
};

export const getLesson6Content = (userName?: string | null): LessonContent => {
  const name = userName ? userName.split(' ')[0] : 'Öğrencimiz';

  return {
    id: '1-6',
    title: 'Enflasyon Nedir? Satın Alma Gücü ve Paranın Sessizce Erimesi',
    readTime: '3 dk okuma + Gerçeklik Testi',
    actionButtonText: 'Anlatımı Okudum, Kendi Enflasyon ve Alım Gücü Testime Geçmek İstiyorum',
    paragraphs: [
      `İlk beş haftada gelir-gider dengeni kurduk, borç planını netleştirdik ve geçen hafta acil durum fonunu güvenceye aldık ${name}. Önce önemli bir ayrımı netleştirelim: 5. Haftada kurduğun acil durum fonunun görevi seni zenginleştirmek değil, kriz gününde borca düşmeni ve yatırımını zararına satmanı önlemektir. Bu hafta inceleyeceğimiz konu ise acil fon hedefini doldurduktan sonra kenarda biriken fazlalık nakit ve her ay uzun vadeli ayırdığın yatırım payı içindir: Enflasyon ve gerçek alım gücü.`,
      `Çoğu kişi enflasyonu yalnızca "etiketlerin pahalanması" olarak bilir ama parasıyla ilgili karar verirken tek bir yanılgıya düşer: Banka ekranındaki TL rakamının büyümesini zenginleşmek sanır. Lusardi ve Mitchell’ın uluslararası finansal okuryazarlık çalışmalarında "Para Yanılsaması" olarak adlandırılan bu durum çok basittir: Hesabındaki 100.000 ₺ yıl sonunda 136.000 ₺’ye çıkmışsa ekranda kâr ediyor gibi görünürsün; oysa aynı yıl aldığın ürün ve hizmetler %40 pahalandıysa elindeki parayla geçen yılki kadar bile alışveriş yapamazsın. ABD Sermaye Piyasası Kurulu (SEC) tam bu yüzden nakitte veya düşük getirili hesaplarda uzun süre beklemenin "risksiz" görünse de alım gücünü eriten gerçek bir risk olduğunu vurgular.`,
      `Üstelik pratikte çoğu kişinin fark etmediği ve hesabını şaşırtan üç gerçek vardır. İlki, Türkiye Cumhuriyet Merkez Bankası’nın (TCMB) da özellikle anlattığı kişisel sepet farkıdır: Resmi enflasyon tüm ülkenin ortalama harcama sepetini ölçer; oysa kirada oturan veya bütçesinin büyük bölümü market ve gıdaya giden birinin kendi yaşam enflasyonu genel ortalamadan farklı çıkar. İkincisi, vergi ve enflasyonun birlikte yarattığı gizli kayıptır: Mevduat veya para piyasası fonundan kesilen vergi (stopaj), enflasyonun üstündeki kazançtan değil, brüt getirinin tamamından alınır. Örneğin 100.000 ₺ paranı yıllık brüt %42 faize koyduğunda, enflasyon %40 ise kâğıt üzerinde öndeymişsin gibi görünür; ama örnek %15 vergi kesildiğinde eline yaklaşık 136.000 ₺ geçer ve %40 pahalanan sepete göre bugünkü parayla alım gücün yaklaşık 97.000 ₺’ye düşer. Üçüncüsü ise yüksek enflasyonda düz çıkarma yanılgısıdır (Nasip Bolatoğlu’nun Türkiye üzerine Fisher Etkisi çalışması): Net getirin %50, enflasyon %40 olduğunda çoğu kişi "50’den 40 çıktı, %10 reel kazandım" sanır; oysa fiyatlar da büyüdüğü için gerçek alım gücü artışın yaklaşık %7’dir. Bu tabloyu net okumak için üç temel kuralı aklında tut:`,
      `Elbette faiz veya sabit getirili araçlar her dönem enflasyonun altında kalmaz; ekonominin dönemine göre vergi sonrası net getiri bazen enflasyonu geçip alım gücünü koruyabilir, bazen de altında kalıp kaybettirebilir. Kritik olan, ekranda yazan brüt orana bakıp karar vermek yerine her zaman "vergi kesildikten ve benim kişisel enflasyonum düştükten sonra elimde gerçekte ne kalıyor?" sorusunu sormaktır.`,
      `Şimdi aşağıdaki 2 Perdeli Sade Gerçeklik Testi’ne geçelim. 1. Perdede Hafta 1–3’teki gerçek harcama ağırlıkların karşına hazır gelecek; kendi hissettiğin fiyat artışlarını kaydırarak resmi ortalamaya kıyasla kendi kişisel enflasyon eşiğini göreceksin. 2. Perdede ise çıkan bu kişisel enflasyonla kendi birikimini (veya tek tıkla 100.000 ₺ sade örneği) yan yana Banka Ekranı ve Bugünkü Parayla Gerçek Alım Gücü aynasında 1’den 5 yıla kadar canlı test edeceksin.`,
    ],
    highlightInsertAfterIndex: 3,
    highlightBullets: [
      {
        prefix: 'Senin Enflasyonun Ortalamadan Farklıdır (TCMB):',
        text: 'Genel enflasyon ülke ortalamasını gösterir. Kendi bütçende kira, gıda veya ulaşımın payı ne kadar yüksekse, paranı korumak için aşman gereken eşik de o harcamaların artışına göre değişir.',
      },
      {
        prefix: 'Enflasyonun Düşmesi Fiyatların Ucuzlaması Değildir (Dezenflasyon):',
        text: 'Yıllık enflasyonun %50’den %30’a inmesi etiketlerin geri gelmesi değil, fiyatların daha yavaş artmaya devam etmesidir. Bu yüzden nakitte bekleyen para, enflasyon düşerken de her yıl alım gücünü kaybetmeye devam eder.',
      },
      {
        prefix: 'Önemli Olan Brüt Rakam Değil, Vergi Sonrası Gerçek Alım Gücüdür:',
        text: 'Vergi (stopaj) getirinin tamamından kesildiği için brüt oran enflasyonun biraz üstünde olsa bile net kazanç geride kalabilir. Uzun vadeli birikimini (acil fonun üstündeki parayı) enflasyonun üstünde tutmak, önümüzdeki haftalarda inceleyeceğimiz yatırım kararının ana nedenidir.',
      },
    ],
    blocks: undefined,
  };
};

export const getLessonContent = (topicId: string, userName?: string | null): LessonContent => {
  if (topicId === '1-6') {
    return getLesson6Content(userName);
  }
  if (topicId === '1-5') {
    return getLesson5Content(userName);
  }
  if (topicId === '1-4') {
    return getLesson4Content(userName);
  }
  if (topicId === '1-3') {
    return getLesson3Content(userName);
  }
  if (topicId === '1-2') {
    return getLesson2Content(userName);
  }
  return getLesson1Content(userName);
};

export function getActiveAcademyTopics(): AcademyTopic[] {
  return UNIT_1_CONFIG.topics.filter((t) => t.status === 'active');
}

export function getAcademyTopicBySlug(slug: string): AcademyTopic | undefined {
  return UNIT_1_CONFIG.topics.find((t) => t.slug === slug);
}

export function getAcademyTopicById(id: string): AcademyTopic | undefined {
  return UNIT_1_CONFIG.topics.find((t) => t.id === id);
}


