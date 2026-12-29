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
      readTime: '3 dk okuma + Borç Röntgen Masası',
    },
    {
      id: '1-5',
      slug: 'acil-durum-fonu-nedir',
      weekNumber: 5,
      title: 'Acil Durum Fonu (Güvenlik Yastığı): Yatırımdan Önceki İlk Zırh',
      shortTitle: 'Acil Durum Fonu (Güvenlik Yastığı)',
      status: 'locked',
      description: 'Borsada en dip fiyattan hisse satmamak için gereken nakit güvencesi.',
      readTime: 'Hafta 5',
    },
    {
      id: '1-6',
      slug: 'enflasyon-nedir-satin-alma-gucu',
      weekNumber: 6,
      title: 'Enflasyon Nedir? Satın Alma Gücü ve Paranın Sessizce Erimesi',
      shortTitle: 'Enflasyon ve Satın Alma Gücü',
      status: 'locked',
      description: 'Parayı nakitte tutmanın neden kesin bir kayıp olduğunu görmek.',
      readTime: 'Hafta 6',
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
    readTime: '3 dk okuma + Borç Röntgen Masası',
    actionButtonText: 'Anlatımı Okudum, Borç Röntgen Masasına Geçmek İstiyorum',
    paragraphs: [
      `Geçtiğimiz üç haftada kendi finansal motorunun temelini adım adım kurduk ${name}: İlk hafta nakit akışındaki sızıntılarla yüzleştik, ikinci hafta harcamalarında pazarlık yaparak taze serbest nakit ürettik, geçen hafta ise 50/30/20 dengesiyle her liraya net bir görev verip aylık yatırım payını kilitledik. Şimdi bu motoru ya içeriden sessizce kemiren ya da doğru kullanıldığında sana yıllar kazandıran en kritik kavramla yüzleşme zamanı: Borçluluk. Pek çok kişi borç kelimesini duyduğunda ya tamamen korkup uzak durur ya da kredi kartı limitini kendi parası gibi görüp kontrolsüzce harcar. Oysa borç ne tek başına düşmandır ne de bedava paradır; borç, en yalın haliyle gelecekteki emeğinden ve gelirinden bugüne kaynak çekmektir.`,
      `Finansal okuryazarlık araştırmaları çok çarpıcı bir gerçeği ortaya koyuyor: İnsanların büyük bölümü bankaların ilan ettiği aylık faiz oranını gerçek maliyet sanıyor ve bileşik borç büyümesini hafife alıyor. Türkiye Bankalar Birliği kaynaklarında da net biçimde görüldüğü üzere, Türkiye’de bireysel kredi ve kredi kartı faizlerinin üzerine %15 KKDF ve %15 BSMV eklendiğinde efektif borç maliyetin ilan edilen oranın tam 1,30 katına çıkar. Yani aylık %4,50 görünen bir kredi kartı veya nakit avans faizi, vergilerle birlikte aylık %5,85’e, yıllık bileşikte ise enflasyonu katlayan ağır bir servet erimesine dönüşür. Tam da bu yüzden FinAi Workspace ekibi olarak her borcu aynı kefeye koymuyor, üçe ayırarak röntgenini çekiyoruz:`,
      `Şimdi seninle bir iş ortağı dürüstlüğüyle en kritik kör noktayı konuşalım ${name}: İyi borç ile kötü borç arasındaki sınır siyah-beyaz değildir; yalnızca borcun adına bakarak karar verilemez. Teoride "iyi borç" sayılan enflasyon altı sabit faizli bir konut kredisi ya da iş ekipmanı kredisi bile, aylık taksiti senin 3. Haftadaki net gelirinin %35–%40’ını aşıp nefes alanını ve yatırım payını yutuyorsa senin bütçende kötü borca, yani aşırı yüke dönüşür. Aynı şekilde ABD Sermaye Piyasası Kurulu’nun (SEC) özellikle uyardığı gibi, "nasıl olsa kazandırır" diyerek kredi çekip borsaya girmek de her gelir seviyesinde tehlikeli bir tuzaktır; çünkü piyasa %30 düştüğünde portföyün erirken bankanın sabit taksiti kuruşu kuruşuna kapına dayanmaya devam eder.`,
      `Peki hâlihazırda yüksek faizli kredi kartı veya tüketici borcun varsa nereden başlamalısın? SEC’nin yatırımcılara verdiği ilk altın kural çok nettir: Yüksek faizli bir borcu kapatmak, neredeyse hiçbir yatırım aracının risksiz sunamayacağı garantili bir getiridir. Çıkışta ise iki kanıtlanmış bilimsel yöntem vardır: Matematiksel olarak en yüksek efektif faizli borçtan başlayıp toplam ödenen faizi en aza indiren Çığ (Avalanche) yöntemi ve en küçük bakiyeli borcu hızla sıfırlayarak sana psikolojik ivme ve alışkanlık kazandıran Kartopu (Snowball) yöntemi. Bugün hiç borcun yoksa da bu ders senin için altın değerindedir; çünkü henüz borca girmemişken güvenli taksit tavanını belirlemek, gelecekteki tüm finansal tuzaklara karşı en güçlü bağışıklıktır.`,
      `Şimdi aşağıdaki İyi Borç / Kötü Borç Röntgen & Kaldıraç Masası’na geçelim ortak. Geçen hafta kilitlediğin aylık gelirin ve yatırım payın masada seni hazır bekliyor. Önce 6 gerçekçi hayat kararını kendi bütçene göre sınıflandırıp taksit kırılma testlerini canlı deneyimleyeceğiz; ardından ister borçsuz ol ister aktif borcun bulunsun, 5. Haftadaki Acil Durum Fonu planına doğrudan aktarılacak canlı borç kalkanını birlikte kilitleyeceğiz.`,
    ],
    highlightInsertAfterIndex: 2,
    highlightBullets: [
      {
        prefix: 'Kötü Borç (Tüketen Borç):',
        text: 'Tatil, anlık tüketim veya kredi kartı asgari ödeme döngüsü gibi borç bittiğinde geride değerlenen hiçbir varlık bırakmayan; vergilerle (×1,30) büyüyerek gelecekteki gelirini ipotek altına alan borçlardır.',
      },
      {
        prefix: 'Gri Alan (Koşullu Borç):',
        text: 'Vade farksız taksitli alışverişler gibi kâğıt üstünde masum görünen; ancak kontrolsüzce üst üste bindiğinde 3. Haftada kilitlediğin yatırım payını sessizce eriten harcamalardır.',
      },
      {
        prefix: 'İyi Borç (Üreten Kaldıraç):',
        text: 'Borç kapandığında elinde değerlenen bir varlık veya gelir musluğunu büyüten bir beceri/ekipman bırakan, enflasyona göre reel maliyeti düşük ve bütçendeki güvenli taksit tavanını aşmayan borçlardır.',
      },
    ],
    blocks: undefined,
  };
};

export const getLessonContent = (topicId: string, userName?: string | null): LessonContent => {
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


