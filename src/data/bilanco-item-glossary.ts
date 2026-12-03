/**
 * FinAi BIST Resmi Mali Tablo Kalem Sözlüğü & Yatırımcı Analiz Rehberi
 *
 * Kurumsal Standart:
 * - Başlıksız, doğrudan konuya giren, ideal 2 (en fazla 3) cümlelik editoryal Türkçe açıklamalar.
 * - Tüm 147 standart BIST (XI_29) kalemi birebir kod bazında tanımlıdır.
 * - Banka (UFRS_K / UFRS_B), Sigorta (UFRS_K / UFRS) ve Faktoring/Leasing (XI_29K)
 *   kalemleri için kapsamlı anahtar kelime ve bölüm tabanlı akıllı eşleştirme içerir.
 */

const XI_29_EXACT_GLOSSARY: Record<string, string> = {
  // === 1. DÖNEN VARLIKLAR ===
  "1A": "Şirketin 1 yıl içinde nakde çevirebileceği veya faaliyetlerinde kullanabileceği kısa vadeli varlıklarının toplamıdır. Düzenli yükselmesi likidite gücünün ve operasyonel hacmin büyüdüğünü gösterir; Kısa Vadeli Yükümlülükler ile kıyaslanarak ödeme gücü ölçülmelidir.",
  "1AA": "Şirketin kasasında ve bankalardaki vadesiz veya kısa vadeli hesaplarında hemen kullanıma hazır bulunan nakit tutarıdır. Yükselmesi finansal esnekliğin arttığını ve borçlanma ihtiyacının azaldığını gösterir; Finansal Borçlar ile kıyaslanarak net nakit durumu incelenmelidir.",
  "1AB": "Şirketin atıl nakdini değerlendirdiği kısa vadeli yatırım fonu, tahvil, bono ve benzeri finansal varlıklardır. Artması nakit fazlasının getiriye yönlendirildiğini gösterir; ana faaliyet kârı ile finansal getiri ayrımı yapılarak değerlendirilmelidir.",
  "1AC": "Şirketin mal veya hizmet satışından doğan, henüz müşterilerden tahsil edilmemiş kısa vadeli alacak tutarıdır. Satış gelirleriyle paralel yükselmesi iş hacminin büyüdüğünü, satışlardan hızlı şişmesi ise tahsilat riskinin arttığını gösterir.",
  "1AD": "Finans, leasing veya faktoring faaliyetlerinden doğan 1 yıldan kısa vadeli alacakları ifade eder. Artması finansman hacminin genişlediğini gösterir; takipteki alacak karşılıklarıyla birlikte okunmalıdır.",
  "1AE": "Ana ticari faaliyet dışındaki ilişkili taraf, vergi veya personel kaynaklı kısa vadeli alacakların toplamıdır. Anormal yükselmesi grup içi fon aktarımına işaret edebileceğinden dipnotlarla birlikte incelenmelidir.",
  "1AEA": "Şirketin sözleşme kapsamında işini tamamladığı ancak henüz faturalamadığı kısa vadeli hak ediş tutarlarıdır. Artması taahhüt ve proje hacminin büyüdüğünü gösterir; nakde dönüşüm hızı takip edilmelidir.",
  "1AF": "Şirketin üretimde kullanacağı hammaddeler, yarı mamuller ve satılmayı bekleyen ticari malların toplam değeridir. Satışlarla uyumlu artması talep hazırlığına, satışlar yavaşlarken şişmesi ise elde mal birikimine işaret eder.",
  "1AG": "Tarım, hayvancılık veya ormancılık faaliyetlerinde bulunan şirketlerin 1 yıl içinde satışa konu olacak canlı varlıklarıdır. Yükselmesi üretim kapasitesinin genişlediğini, değerleme değişiklikleri ise dönemsel kâr etkisini gösterir.",
  "1AH": "Peşin ödenmiş giderler, devreden KDV ve diğer kısa vadeli varlık kalemlerinin toplamıdır. Dönen varlıklar içindeki payının sınırlı ve dengeli kalması bilanço kalitesi açısından sağlıklı kabul edilir.",
  "1AI": "Satış amaçlı elde tutulan varlıklar hariç tutularak hesaplanan Dönen Varlıklar ara toplamıdır. Şirketin devam eden operasyonlarına ait kısa vadeli varlık tabanını net biçimde gösterir.",
  "1AJ": "Şirketin 1 yıl içinde elden çıkarmayı planladığı gayrimenkul, makine veya bağlı ortaklık varlıklarıdır. Yükselmesi varlık satışı yoluyla nakit girişi veya sadeleşme planlandığına işaret eder.",

  // === 1. DURAN VARLIKLAR ===
  "1AK": "Şirketin 1 yıldan uzun süre elinde tutacağı fabrika, makine, tesis ve uzun vadeli yatırımlarının toplamıdır. İstikrarlı yükselmesi şirketin uzun vadeli üretim kapasitesini ve varlık tabanını büyüttüğünü gösterir.",
  "1B": "Vadesi 1 yıldan uzun olan müşteri ve ticari satış alacaklarının toplamıdır. Yüksek enflasyon dönemlerinde bu kalemin büyümesi nakde dönüş süresinin uzadığına ve işletme sermayesi yükünün arttığına işaret eder.",
  "1BA": "Finans sektörü operasyonlarından kaynaklanan 1 yıldan uzun vadeli alacak tutarıdır. Yükselmesi uzun vadeli kredi veya finansman portföyünün genişlediğini gösterir.",
  "1BB": "Ticari faaliyet dışındaki uzun vadeli depozito, teminat ve ilişkili taraf alacaklarını kapsar. Toplam varlıklar içindeki payının makul seviyede kalması sermaye verimliliği açısından önemlidir.",
  "1BBA": "Uzun vadeli sözleşmelerden doğan ve 1 yıldan sonra faturalanacak hak ediş varlıklarıdır. Büyük ölçekli proje ve taahhüt şirketlerinde gelecek yıllara yayılan iş hacmini gösterir.",
  "1BC": "Şirketin stratejik amaçla uzun vadeli elde tuttuğu iştirak hisseleri ve finansal yatırımlardır. Yükselmesi şirketin yeni alanlara ortaklık veya yatırım yoluyla büyüdüğünü gösterir.",
  "1BD": "Şirketin önemli etkiye sahip olduğu ancak tam konsolide etmediği iştiraklerdeki özkaynak payıdır. Düzenli artması iştiraklerin kâr ürettiğini ve şirket değerine katkı sağladığını gösterir.",
  "1BE": "Uzun vadeli tarım, meyve bahçesi veya damızlık hayvancılık varlıklarının defter değeridir. Artması şirketin uzun vadeli biyolojik üretim altyapısına yatırım yaptığını gösterir.",
  "1BF": "Kira geliri veya değer artışı elde etmek amacıyla tutulan arsa, bina ve ticari gayrimenkullerdir. Yükselmesi gayrimenkul portföyünün büyüdüğünü veya yeniden değerleme kazancı oluştuğunu gösterir.",
  "1BFA": "Üretim veya geliştirme süreci 1 yıldan uzun süren proje ve uzun vadeli stokların tutarıdır. Özellikle inşaat, savunma ve ağır sanayi şirketlerinde gelecek dönem teslimat hacmini yansıtır.",
  "1BFAA": "Şirketin uzun vadeli kiraladığı mağaza, ofis, araç veya tesislerin TFRS 16 kapsamındaki varlık değeridir. Yükselmesi şubeleşme ve operasyonel ağın genişlediğini gösterir; kira yükümlülükleriyle birlikte okunmalıdır.",
  "1BG": "Şirketin üretimde kullandığı fabrika, arazi, makine, teçhizat ve demirbaşların net defter değeridir. Düzenli yükselmesi şirketin kapasite yatırımı yaptığını ve üretim gücünü büyüttüğünü gösterir.",
  "1BGA": "Şirketin başka bir işletmeyi satın alırken ödediği bedelin net defter değerini aşan kısmıdır. Büyümenin satın almalarla desteklendiğini gösterir; değer düşüklüğü riski nedeniyle özkaynaklara oranı izlenmelidir.",
  "1BH": "Yazılım, lisans, marka, patent ve imtiyaz hakları gibi fiziksel olmayan uzun vadeli varlıklardır. Yükselmesi şirketin teknoloji, Ar-Ge ve fikri mülkiyet yatırımlarını artırdığını gösterir.",
  "1BJ": "Geçmiş dönem zararları veya muhasebe farkları nedeniyle gelecekte daha az vergi ödenmesini sağlayacak vergi alacağıdır. Şirket gelecekte kâr ürettikçe vergi yükünü azaltıcı destek sağlar.",
  "1BK": "Uzun vadeli peşin ödenmiş giderler ve diğer sınıflandırılmamış duran varlık kalemlerinin toplamıdır. Duran varlıklar içindeki payı düşük olduğu sürece bilanço şeffaflığı yüksek kabul edilir.",
  "1BL": "Şirketin sahip olduğu tüm dönen ve duran varlıkların toplam büyüklüğüdür (Aktif Toplamı). İstikrarlı yükselmesi şirketin ölçek olarak büyüdüğünü gösterir; bu büyümenin özkaynaklarla mı yoksa borçla mı finanse edildiği kontrol edilmelidir.",
  "1BM": "Bilançonun pasif tarafını oluşturan tüm borçların ve özkaynakların başlık katmanıdır. Şirketin varlıklarını hangi kaynaklarla finanse ettiğini gösteren alt kalemlerin toplam yapısını temsil eder.",

  // === 2. KISA VADELİ YÜKÜMLÜLÜKLER ===
  "2A": "Şirketin 1 yıl içinde ödemesi gereken tüm finansal, ticari ve operasyonel borçlarının toplamıdır. Dönen Varlıkların bu tutarı rahatça karşılaması (Cari Oran > 1,5) kısa vadeli ödeme sağlığı açısından kritiktir.",
  "2AA": "1 yıl içinde vadesi dolacak banka kredileri, tahvil anaparaları ve finansal kiralama borçlarıdır. Hızlı yükselmesi kısa vadeli finansman baskısının ve faiz gideri riskinin arttığına işaret eder; Nakit kalemiyle birlikte incelenmelidir.",
  "2AAG": "Türev araç yükümlülükleri ve diğer kısa vadeli finansal sözleşme borçlarının toplamıdır. Kur ve faiz dalgalanmalarında şirketin taşıdığı ek finansal yükü gösterir.",
  "2AAGAA": "Şirketin mal veya hizmet aldığı tedarikçilere 1 yıl içinde ödeyeceği fatura borçlarıdır. Satışlarla uyumlu artması tedarikçi finansmanı avantajı sağlarken, aşırı şişmesi ödeme güçlüğüne işaret edebilir.",
  "2AAGAB": "Ticari faaliyet dışındaki ortaklara, personele veya ilişkili taraflara olan kısa vadeli borçlardır. Yüksek tutarlı değişimler şirket içi finansman hareketlerini gösterir.",
  "2AAGAC": "Müşterilerden önceden tahsil edilmiş avanslar ve henüz teslim edilmemiş sipariş yükümlülükleridir. Yükselmesi güçlü sipariş talebine ve peşin nakit girişine işaret ettiği için çoğu sektörde olumlu değerlendirilir.",
  "2AAGB": "Finans sektörü operasyonlarından kaynaklanan 1 yıldan kısa vadeli borç tutarıdır. Sektörel fonlama hacmindeki değişimi yansıtır.",
  "2AAGC": "Devletten alınan ve 1 yıl içinde gelir tablosuna yansıtılacak teşvik ve hibe yükümlülükleridir. Yatırım ve ihracat desteklerinden yararlanma düzeyini gösterir.",
  "2AAGCA": "Peşin tahsil edilmiş ancak henüz dönem geliri olarak kaydedilmemiş kısa vadeli ertelenmiş gelirlerdir. Önümüzdeki çeyreklerde satış geliri olarak bilançodan gelir tablosuna aktarılacaktır.",
  "2AAGD": "Şirketin elde ettiği kâr üzerinden kısa vadede devlete ödeyeceği kurumlar vergisi borcudur. Vergi yükümlülüğünün oluşması şirketin vergi matrahı doğuran kârlı bir dönem geçirdiğini gösterir.",
  "2AAGE": "Dava, garanti, ikramiye veya izin gibi kısa vadede nakit çıkışı doğurabilecek ihtiyatlı borç karşılıklarıdır. Ani yükselişler olası hukuki veya operasyonel yükümlülüklere işaret edebilir.",
  "2AAGF": "Ödenecek vergi, SGK kesintileri ve diğer kısa vadeli muhtelif yükümlülüklerin toplamıdır. İşletmenin büyüklüğüne paralel olağan seyretmesi beklenir.",
  "2AAGG": "Satış amaçlı varlıklara ilişkin borçlar hariç tutularak hesaplanan Kısa Vadeli Yükümlülükler ara toplamıdır. Şirketin devam eden faaliyetlerinden doğan 1 yıllık ödeme yükünü özetler.",
  "2AAGH": "Satışa çıkarılmış duran varlıklara veya bağlı ortaklıklara doğrudan bağlı olan kısa vadeli borçlardır. İlgili varlığın satışı tamamlandığında bilançodan çıkış yapacaktır.",

  // === 2. UZUN VADELİ YÜKÜMLÜLÜKLER ===
  "2B": "Şirketin vadesi 1 yıldan uzun olan tüm kredi, tahvil, karşılık ve vergi yükümlülüklerinin toplamıdır. Yatırım projelerini uzun vadeli finanse etmek sağlıklıdır; ancak Özkaynaklara oranı aşırı yükselirse kaldıraç riski artar.",
  "2BA": "Vadesi 1 yıldan uzun banka kredileri, ihraç edilmiş tahviller ve uzun vadeli finansal kiralama borçlarıdır. Yatırımların uzun vadeye yayıldığını gösterir; faiz yükü ve FAVÖK'e oranı (Net Borç / FAVÖK) takip edilmelidir.",
  "2BB": "Vadesi 1 yıldan uzun türev ve benzeri diğer finansal sözleşme yükümlülükleridir. Uzun vadeli finansman yapısındaki ek taahhütleri gösterir.",
  "2BBA": "Tedarikçilere 1 yıldan uzun vadede ödenecek ticari borç tutarıdır. Genellikle büyük makine ve ekipman alımlarında sağlanan uzun vadeli tedarikçi finansmanını yansıtır.",
  "2BBB": "Ticari faaliyet dışındaki uzun vadeli borçlar ve alınan depozito/teminatları kapsar. Toplam kaynaklar içindeki ağırlığı düşük ve istikrarlı olmalıdır.",
  "2BBBA": "Teslimatı 1 yıldan uzun sürecek projeler için müşterilerden peşin alınmış uzun vadeli avanslardır. Uzun soluklu sipariş birikimini ve faizsiz nakit kaynağını gösterir.",
  "2BC": "Finans sektörü faaliyetlerinden doğan 1 yıldan uzun vadeli fonlama ve borç tutarıdır. Uzun vadeli kaynak yapısındaki büyümeyi ifade eder.",
  "2BD": "Uzun vadeli yatırım projeleri kapsamında devletten alınan ve yıllara yayılarak gelire dönüşecek teşviklerdir. Şirketin desteklenen stratejik yatırımlarını yansıtır.",
  "2BDA": "Gelecek yıllara ait peşin tahsil edilmiş gelirlerin uzun vadeli kısmıdır. İlgili dönemler geldikçe gelir tablosuna kademeli olarak yansıyacaktır.",
  "2BE": "1 yıldan uzun vadede gerçekleşmesi beklenen yükümlülükler için ayrılan ihtiyatlı karşılıklardır. Şirketin olası uzun vadeli riskleri önceden bilançoya yansıttığını gösterir.",
  "2BF": "Çalışanların kıdem tazminatı ve benzeri uzun vadeli hakları için ayrılan karşılık tutarıdır. Çalışan sayısı ve ücret artışlarına paralel yükselmesi olağandır.",
  "2BG": "Yeniden değerleme ve muhasebe farkları nedeniyle gelecek dönemlerde ödenmesi öngörülen vergi yükümlülüğüdür. Çoğunlukla gayrimenkul veya maddi duran varlık değer artışlarından kaynaklanır ve anlık nakit çıkışı yaratmaz.",
  "2BH": "Diğer sınıflara girmeyen uzun vadeli muhtelif yükümlülüklerin toplamıdır. Toplam pasif içindeki payının sınırlı kalması beklenir.",

  // === 2. ÖZKAYNAKLAR ===
  "2N": "Toplam Varlıklardan tüm borçlar düşüldükten sonra şirket ortaklarına kalan net servet (defter değeri) toplamıdır. Enflasyonun üzerinde düzenli yükselmesi şirketin gerçek değer ürettiğini ve sağlam büyüdüğünü gösterir.",
  "2O": "Azınlık payları hariç tutulduğunda doğrudan borsadaki ana ortaklık hissedarlarına ait olan net özkaynak tutarıdır. PD/DD çarpanı ve Özkaynak Kârlılığı (ROE) hesaplamalarında temel referans olarak kullanılır.",
  "2OA": "Şirketin ticaret sicilinde tescilli ve ortaklar tarafından ödenmiş nominal sermaye tutarıdır. Bedelli veya bedelsiz sermaye artırımlarında yükselir; tek başına şirket büyüklüğünü değil sermaye tabanını gösterir.",
  "2OC": "Şirketin kendi hisselerini geri alması veya karşılıklı iştirak yapısı nedeniyle özkaynaklardan düşülen düzeltme kalemidir. Genellikle hisse geri alım programlarında negatif bakiye olarak izlenir.",
  "2OCA": "Halka arz veya sermaye artırımlarında hisselerin nominal değerinin üzerinde satılmasıyla kasaya giren ek özsermayedir. Şirketin borçlanmadan güçlü nakit ve sermaye yarattığını gösterir.",
  "2OCB": "Gayrimenkul, tesis veya finansal varlıkların gerçeğe uygun değer artışlarından doğan özkaynak fonudur. Varlık değerlemelerinin şirketin defter değerini ne ölçüde desteklediğini yansıtır.",
  "2OCC": "Yurt dışı bağlı ortaklıkların yabancı para bilançolarının TL'ye çevrilmesinden doğan kur farkı etkisidir. Yurt dışı operasyonları güçlü ihracatçı ve global şirketlerde kur hareketleriyle paralel değişir.",
  "2OCD": "Yasal mevzuat veya şirket ana sözleşmesi gereği kârdan ayrılarak dağıtıma kapatılan yedek akçelerdir. Şirketin geçmişte düzenli kâr ürettiğini ve iç kaynak biriktirdiğini gösterir.",
  "2OCE": "Önceki yıllarda elde edilip temettü olarak dağıtılmayarak şirket bünyesinde bırakılan birikmiş kâr veya zararlardır. Düzenli artması şirketin kendi iç kaynaklarıyla büyüdüğünü, derin negatif bakiye ise geçmiş zarar birikimini gösterir.",
  "2OCF": "İçinde bulunulan mali yılın ilgili dönemine kadar elde edilen net kâr veya zarar tutarıdır. Pozitif ve yükselen seyri doğrudan Özkaynakları büyütür; Gelir Tablosundaki Net Dönem Kârı ile birebir örtüşür.",
  "2OD": "Enflasyon muhasebesi sermaye düzeltme farkları ve diğer özkaynak kalemlerinin toplamıdır. Özellikle yüksek enflasyon dönemlerinde özkaynak tabanındaki reel güncellemeyi yansıtır.",
  "2ODA": "Şirketin tam konsolide ettiği bağlı ortaklıklarda diğer hissedarlara ait olan özkaynak payıdır. Ana ortaklık hissedarlarının payını ayrıştırmak için Toplam Özkaynaklar içinde ayrıca gösterilir.",
  "2ODB": "Şirketin tüm kısa/uzun vadeli borçları ile Özkaynaklarının toplamıdır (Pasif Toplamı). Muhasebe denkliği gereği her zaman Toplam Varlıklara birebir eşittir ve şirketin finansman ölçeğini gösterir.",

  // === 3. GELİR TABLOSU ===
  "3B": "Şirketin aktif olarak devam eden ana iş kollarına ait gelir ve gider bölümünün başlangıç katmanıdır. Tüm ciro ve faaliyet kârlılığı kalemleri bu başlık altında raporlanır.",
  "3C": "Şirketin ana faaliyet konusu kapsamında müşterilere yaptığı mal ve hizmet satışlarından elde ettiği net cirodur. Enflasyonun üzerinde istikrarlı yükselmesi şirketin pazar payını ve iş hacmini büyüttüğünü gösterir.",
  "3CA": "Satılan ürün veya hizmetlerin üretimi ve tedariki için katlanılan doğrudan hammadde, enerji ve işçilik maliyetleridir. Satış Gelirlerine oranının düşmesi şirketin maliyet kontrolünün ve fiyatlama gücünün iyileştiğini gösterir.",
  "3CAA": "Ticari faaliyetlere doğrudan bağlı diğer ek gelir veya giderlerin net etkisidir. Brüt kâr üzerinde tamamlayıcı rol oynar.",
  "3CAB": "Ticari mal ve hizmet satışlarından doğrudan satış maliyetleri düşüldükten sonra kalan brüt kâr tutarıdır. Yükselmesi çekirdek iş modelinin kârlı çalıştığını gösterir.",
  "3CAC": "Finans sektörü faaliyetlerinden elde edilen faiz, ücret, prim ve komisyon gelirlerinin toplamıdır. Finansal iştiraki bulunan şirketlerde operasyonel gelir katkısını gösterir.",
  "3CAD": "Finans sektörü faaliyetleri nedeniyle katlanılan doğrudan faiz, komisyon ve hizmet giderleridir. Gelirle kıyaslanarak finansal operasyon marjı ölçülür.",
  "3CAE": "Finans sektörü operasyonlarına ilişkin diğer yan gelir ve giderlerin net bakiyesidir. Finansal brüt kâr hesaplamasına dahil edilir.",
  "3CAF": "Finans sektörü gelirlerinden doğrudan giderler düşüldükten sonra elde edilen brüt kârdır. Finansal faaliyet yürüten grupların çekirdek verimliliğini gösterir.",
  "3CB": "Brüt kâr aşamasındaki diğer sınıflandırılmamış gelir ve giderlerin net toplamıdır. Genellikle ana üretim şirketlerinde sıfır veya düşük tutarlıdır.",
  "3D": "Satış Gelirlerinden Satışların Maliyeti düşüldükten sonra şirketin elinde kalan ana ticari kârdır. Brüt Kâr Marjının (Brüt Kâr / Satışlar) yükselmesi şirketin güçlü fiyatlama ve verimlilik kazandığını gösterir.",
  "3DA": "Ürünlerin satışı, lojistiği, reklamı ve müşteriye ulaştırılması için yapılan pazarlama giderleridir. Satış gelirlerine oranının dengeli kalması büyümenin verimli yönetildiğini gösterir.",
  "3DB": "Yönetim kadrosu, merkez ofis, hukuk, danışmanlık ve genel idari işleyiş giderlerinin toplamıdır. Ciro büyürken bu giderin daha yavaş artması şirkette ölçek ekonomisi oluştuğunu gösterir.",
  "3DC": "Yeni ürün, teknoloji ve süreç geliştirmek için yapılan Ar-Ge harcamalarıdır. Teknoloji ve sanayi şirketlerinde bu kalemin düzenli olması uzun vadeli rekabet gücüne yapılan yatırımı gösterir.",
  "3DD": "Ticari alacak kur farkı, vade farkı ve benzeri esas faaliyet kaynaklı yan gelirlerdir. Ana kâr kalitesini ölçerken satış kaynaklı kârdan ayrı değerlendirilmelidir.",
  "3DE": "Ticari borç kur farkı, şüpheli alacak karşılığı ve benzeri esas faaliyet kaynaklı yan giderlerdir. Ani artışlar kur baskısı veya tahsilat sorununa işaret edebilir.",
  "3DEA": "Faaliyet kârı öncesinde sınıflandırılan ek faaliyet gelir ve giderlerinin net tutarıdır. Operasyonel kâr köprüsünün ara kalemidir.",
  "3DF": "Brüt kârdan tüm pazarlama, yönetim, Ar-Ge ve diğer faaliyet giderleri düşüldükten sonra kalan esas iş kârıdır (EBIT). Düzenli yükselmesi şirketin ana işinin güçlü nakit ve kâr ürettiğini kanıtlar.",
  "3H": "Diğer faaliyet gelir ve giderleri arındırılarak ölçülen saf esas faaliyet kârıdır. Kur farkı gibi tek seferlik etkiler dışlandığında şirketin gerçek operasyonel performansını en net gösteren kalemlerden biridir.",
  "3HA": "Gayrimenkul/varlık satışı, temettü, kira ve finansal yatırım değerleme artışlarından elde edilen gelirlerdir. Net kârı yükseltebilir ancak tekrarlanabilirliği ana faaliyet kârına göre daha düşüktür.",
  "3HAA": "Yatırım amaçlı varlıkların satış zararı veya gerçeğe uygun değer düşüşlerinden doğan giderlerdir. Operasyon dışı varlık değerleme baskısının kâra etkisini gösterir.",
  "3HAB": "Yatırım faaliyetleri bölümünde yer alan diğer ek gelir ve giderlerin net etkisidir. Finansman öncesi kâr tutarına dahil edilir.",
  "3HAC": "Şirketin özkaynak yöntemiyle değerlediği iştiraklerinin dönem kâr veya zararından şirkete düşen paydır. İştirak portföyü güçlü holdinglerde kârlılığın önemli bir motorudur.",
  "3HACA": "Faiz ve finansman giderleri ödenmeden önce şirketin hem faaliyetten hem yatırımlardan ürettiği toplam kârdır. Şirketin finansman yükünü ne kadar rahat karşılayabildiğini gösterir.",
  "3HB": "Mevduat faizi, kur farkı geliri ve benzeri esas faaliyet dışı finansal gelirlerin toplamıdır. Net nakit pozisyonu güçlü şirketlerde kârlılığı destekleyen önemli bir unsurdur.",
  "3HC": "Kredi faizleri, tahvil kuponları ve finansal borç kur farkı giderlerinin toplamıdır. Yüksek faiz ortamında hızlı yükselmesi borçlu şirketlerin net kârını ciddi biçimde baskılayabilir.",
  "3HCA": "Vergi öncesi kâr hesaplamasında finansman dışı diğer gelir ve giderlerin toplam etkisidir. Tek seferlik kalemlerin net kâr üzerindeki payını anlamaya yardımcı olur.",
  "3I": "Devam eden faaliyetlerden elde edilen tüm gelir ve giderler sonrası vergi ödenmeden önceki kâr tutarıdır. Vergi oranı değişimlerinden arındırılmış şekilde şirketin dönem performansını gösterir.",
  "3IA": "Dönem vergisi ve ertelenmiş verginin net toplamından oluşan toplam vergi gelir veya gideridir. Pozitif değer vergi geliri (avantajı), negatif değer ise vergi gideri anlamına gelir.",
  "3IB": "İlgili dönemin yasal kârı üzerinden devlete tahakkuk eden güncel kurumlar vergisi gideridir. Şirketin fiili nakit vergi yükünü gösterir.",
  "3IC": "Muhasebe ve vergi mevzuatı arasındaki geçici farklardan doğan, anlık nakit çıkışı yaratmayan vergi gelir veya gideridir. Enflasyon muhasebesi ve yeniden değerleme dönemlerinde net kârda belirgin dalgalanma yaratabilir.",
  "3ID": "Kurumlar ve ertelenmiş vergi dışında kalan diğer yasal vergi düzeltme kalemleridir. Genellikle sınırlı etkiye sahiptir.",
  "3J": "Şirketin aktif olarak sürdürdüğü iş kollarından vergi sonrası elde ettiği net dönem kârıdır. Durdurulan faaliyet etkisi hariç tutulduğunda şirketin kalıcı kârlılığını yansıtır.",
  "3K": "Satılan veya kapatılan iş kollarının gelir tablosundaki ayrı raporlama bölümüdür. Sürdürülen faaliyet performansını tek seferlik kapanış etkilerinden ayırır.",
  "3KA": "Elden çıkarılan veya sonlandırılan iş kollarının vergi sonrası net kâr veya zararıdır. Gelecek dönem tahminlerinde tekrarlanmayacak tek seferlik etki olarak değerlendirilmelidir.",
  "3L": "Şirketin tüm faaliyet, yatırım, finansman ve vergi etkileri sonrası dönem sonunda ulaştığı nihai net kâr veya zarardır. İstikrarlı büyümesi hisse değerini destekler; ancak kârın nakit akışıyla desteklenip desteklenmediği kontrol edilmelidir.",
  "3LA": "Dönem net kârının ana ortaklık hissedarları ile azınlık payları arasındaki paylaşım başlığıdır. Altındaki iki satır kârın kime ait olduğunu ayırır.",
  "3LB": "Konsolide edilen bağlı ortaklıkların kâr veya zararından diğer azınlık ortaklara düşen kısımdır. Borsa yatırımcısına ait net kârı bulmak için toplam kârdan ayrıştırılır.",
  "3Z": "Toplam dönem net kârından azınlık payları düşüldükten sonra doğrudan borsa hissedarlarına ait olan net kârdır. F/K oranı ve Hisse Başına Kâr hesaplamalarında esas alınan en kritik kâr kalemidir.",
  "3ZD": "Ana ortaklık net dönem kârının dolaşımdaki pay adedine bölünmesiyle bulunan hisse başına kazançtır (HBK). Düzenli yükselmesi hisse senedinin temel değerinin güçlendiğini gösterir.",
  "3ZE": "Olası pay opsiyonları veya dönüştürülebilir araçlar dahil edilerek hesaplanan muhafazakâr hisse başına kazançtır. Sermaye seyrelme etkisini dikkate alarak pay başına kârlılığı ölçer.",
  "3ZF": "Yalnızca devam eden ana faaliyetlerden elde edilen kârın hisse başına düşen tutarıdır. Tek seferlik varlık satışlarını dışlayarak kalıcı hisse başı kârı gösterir.",
  "3ZG": "Devam eden faaliyetlerden elde edilen kârın olası sermaye seyrelmesi sonrası hisse başına tutarıdır. Uzun vadeli yatırımcılar için en ihtiyatlı pay başına kazanç ölçütüdür.",

  // === 4. DİPNOTLAR & NAKİT AKIŞI ===
  "4B": "Maddi ve maddi olmayan duran varlıkların dönem içindeki yıpranma ve itfa payı tutarıdır. Nakit çıkışı yaratmayan bir gider olduğundan FAVÖK hesaplamasında Faaliyet Kârına geri eklenir.",
  "4BA": "Çalışanların kıdem tazminatı yükümlülüklerine ilişkin dönemlik gider veya karşılık tutarıdır. Personel yapısı ve yasal kıdem tavanı artışlarına paralel değişir.",
  "4BB": "Dönem içinde katlanılan toplam kredi faizi ve finansman maliyetlerinin dipnot özetidir. Faaliyet Kârına oranının düşük kalması şirketin borç servis gücünün sağlıklı olduğunu gösterir.",
  "4BC": "Şirketin Türkiye iç pazarında gerçekleştirdiği toplam brüt satış gelirleridir. İç talep dinamiklerine ve yurt içi pazar payına olan duyarlılığı gösterir.",
  "4BD": "Şirketin yurt dışına yaptığı ihracat ve döviz bazlı satışların toplam tutarıdır. Toplam satışlar içindeki payının yüksek olması şirketi kur artışlarına karşı doğal olarak korur.",
  "4BE": "Şirketin döviz cinsinden varlıkları ile döviz borçları arasındaki net farktır. Pozitif değer kur artışından kur farkı geliri yazılacağını, yüksek negatif değer ise kur riski taşındığını gösterir.",
  "4BEA": "Türev koruma (hedge) hariç tutulduğunda şirketin bilançosundaki net parasal döviz fazlası veya açığıdır. Doğrudan bilanço kaynaklı kur hassasiyetini ölçer.",
  "4BEB": "Türev finansal koruma (hedge) sözleşmeleri dahil edildikten sonraki gerçek net yabancı para pozisyonudur. Şirketin kur riskini ne ölçüde başarıyla yönettiğini gösterir.",
  "4C": "Şirketin ana iş faaliyetlerinden dönem içinde kasasına giren veya kasasından çıkan gerçek net nakittir. Net kârdan yüksek ve pozitif seyretmesi kâr kalitesinin çok güçlü olduğunu gösterir.",
  "4CA": "Nakit akış tablosunun başlangıç noktası olan dönem kârı veya vergi öncesi kâr tutarıdır. Muhasebe kârını gerçek nakde dönüştürmek için sonraki düzeltme kalemleriyle birleştirilir.",
  "4CAA": "Muhasebe kârına eklenen veya çıkarılan amortisman, karşılık ve değerleme gibi nakit dışı düzeltmelerin toplamıdır. Kâr ile nakit arasındaki köprüyü kurar.",
  "4CAB": "Dönem kârından düşülmüş ancak kasadan nakit çıkışı gerektirmeyen amortisman ve itfa tutarıdır. Gerçek nakit üretimini bulmak için işletme nakit akışına geri eklenir.",
  "4CAC": "Kıdem, dava veya değer düşüklüğü karşılıklarındaki nakit çıkışı yaratmayan dönemlik değişimdir. İşletme nakit akışının netleştirilmesinde kullanılır.",
  "4CAD": "Faiz, vergi, kur farkı ve yeniden değerleme gibi nakit dışı diğer gelir ve gider düzeltmeleridir. Özellikle değerleme kazancı yüksek şirketlerde kâr-nakit farkını açıklar.",
  "4CAE": "Alacak, stok ve ticari borç değişimleri öncesinde şirketin faaliyetlerinden ürettiği ham nakit kârdır. Çekirdek operasyonların nakit üretme potansiyelini gösterir.",
  "4CAF": "Stok, ticari alacak ve ticari borçlardaki değişimin nakde olan net etkisidir. Pozitif değer işletme sermayesinden nakit çözüldüğünü, negatif değer ise büyümeyi finanse etmek için nakit bağlandığını gösterir.",
  "4CAG": "İşletme sermayesi değişimleri dahil edildikten sonra ana faaliyetten elde edilen net nakit tutarıdır. Şirketin günlük ticari döngüsünün nakit yaratıp yaratmadığını kanıtlar.",
  "4CAH": "Vergi ödemeleri, kıdem ödemeleri ve diğer işletme faaliyetlerinden kaynaklanan nakit giriş/çıkışlarıdır. Esas faaliyet nakdini nihai İşletme Nakit Akışına dönüştürür.",
  "4CAI": "Şirketin fabrika, makine, tesis ve teknoloji için yaptığı sabit sermaye yatırımlarıdır (CapEx). Negatif tutar şirketin gelecek büyüme için yatırım harcaması yaptığını gösterir.",
  "4CAJ": "İştirak alım-satımı, finansal yatırım hareketleri veya alınan temettülerden doğan diğer yatırım nakitleridir. Şirketin portföy ve ortaklık hamlelerini yansıtır.",
  "4CAK": "Sabit sermaye yatırımları ve diğer yatırım faaliyetlerinden kaynaklanan toplam net nakit akışıdır. Genellikle büyüyen şirketlerde yeni yatırımlar nedeniyle negatif seyreder.",
  "4CB": "İşletme Nakit Akışından Sabit Sermaye Yatırımları düşüldükten sonra şirketin elinde serbestçe kalan nakittir (FCF). Pozitif ve yükselen Serbest Nakit Akımı, şirketin borç ödeyebileceğini ve düzenli temettü dağıtabileceğini gösterir.",
  "4CBA": "Dönem içinde yeni kredi kullanımı ile mevcut finansal borç geri ödemelerinin net farkıdır. Pozitif değer borçlanarak nakit girişi, negatif değer ise borç azaltımı yapıldığını gösterir.",
  "4CBB": "Şirketin dönem içinde hissedarlarına nakit olarak dağıttığı toplam kâr payı tutarıdır. Düzenli nakit çıkışı şirketin hissedar dostu temettü politikası izlediğini gösterir.",
  "4CBC": "Bedelli sermaye artırımı veya halka arz yoluyla ortaklardan şirkete giren taze nakit sermayedir. Borçsuz büyüme veya bilanço güçlendirme kaynağı olarak değerlendirilir.",
  "4CBD": "Faiz ödemeleri, kira ödemeleri ve hisse geri alımları gibi diğer finansman nakit hareketleridir. Finansman maliyetinin kasaya doğrudan etkisini gösterir.",
  "4CBE": "Kredi kullanımı, borç ödemesi, temettü ve sermaye artırımı kaynaklı tüm finansman nakitlerinin net toplamıdır. Şirketin dış kaynak mı çektiğini yoksa borç/temettü mü ödediğini özetler.",
  "4CBF": "Kur çevrim farkları hariç tutulduğunda dönem içinde şirketin toplam nakdinde yaşanan net artış veya azalıştır. İşletme, yatırım ve finansman nakit akışlarının bileşkesidir.",
  "4CBG": "Döviz cinsinden tutulan nakit varlıkların kur değişiminden kaynaklanan TL karşılığı değer farkıdır. Döviz fazlası olan şirketlerde kur artış dönemlerinde nakit bakiyesini yukarı taşır.",
  "4CBH": "Sınıflandırılmamış diğer olağandışı nakit giriş veya çıkışlarının net tutarıdır. Nakit değişim tablosunu dengeler.",
  "4CBI": "Tüm faaliyet, yatırım, finansman ve kur etkileri dahil dönem boyunca kasadaki toplam nakit değişimidir. Pozitif olması şirketin dönemi daha yüksek nakit rezerviyle kapattığını gösterir.",
  "4CBJ": "Kısıtlı nakit veya vade farkı gibi ek nakit benzeri hareketlerin düzeltme kalemidir. Dönem sonu nakit mutabakatını tamamlar.",
  "4CBK": "Şirketin ilgili mali dönemin başında kasasında ve bankalarında bulunan açılış nakit tutarıdır. Dönem içindeki nakit üretiminin başlangıç referansını oluşturur.",
  "4CBL": "Tüm dönem hareketleri sonrası şirketin dönem sonunda elinde kalan nihai nakit ve nakit benzerleri bakiyesidir. Bilançodaki Nakit ve Nakit Benzerleri kalemiyle uyumlu seyretmesi beklenir."
};

function normalizeItemCode(code: string): string {
  const c = (code || "").trim().toUpperCase();
  return c.startsWith("A") && c.length > 1 && /[1-4]/.test(c[1]) ? c.slice(1) : c;
}

/**
 * Banka (UFRS_K / UFRS_B), Sigorta (UFRS_K / UFRS) ve Faktoring (XI_29K)
 * dahil tüm 626 BIST hissesinin her kalemi için 2 cümlelik editoryal açıklama döner.
 */
export function getBilancoItemExplanation(
  code: string,
  descTr: string,
  financialGroup?: string
): string {
  const cleanCode = (code || "").trim().toUpperCase();
  const normCode = normalizeItemCode(cleanCode);
  const lower = (descTr || "").toLocaleLowerCase("tr-TR").trim();

  // 1. Standart XI_29 birebir kod eşleşmesi
  if (!financialGroup || financialGroup === "XI_29") {
    if (XI_29_EXACT_GLOSSARY[cleanCode]) {
      return XI_29_EXACT_GLOSSARY[cleanCode];
    }
  }

  // 2. Banka / Sigorta / Faktoring / Genel anahtar kelime bazlı kesin eşleştirmeler
  if (lower.includes("aktif toplam") || lower.includes("toplam varlık")) {
    return "Kurumun sahip olduğu tüm kısa ve uzun vadeli varlıkların toplam büyüklüğüdür. İstikrarlı yükselmesi ölçek büyümesini gösterir; bu büyümenin özkaynak kârlılığı ve borç dengesiyle desteklenmesi önemlidir.";
  }
  if (lower.includes("pasif toplam") || lower.includes("toplam kaynak")) {
    return "Kurumun tüm yükümlülükleri ile özkaynaklarının toplamıdır ve her zaman Aktif Toplamına eşittir. Varlıkların ne kadarının borç/mevduat, ne kadarının özsermaye ile finanse edildiğini gösterir.";
  }
  if (lower.includes("nakit değerler ve merkez bankası") || lower === "i. nakit değerler" || lower.includes("nakit ve nakit benzer")) {
    return "Kurumun kasasında, bankalarda veya Merkez Bankası nezdinde hemen kullanıma hazır tuttuğu en likit varlıklardır. Güçlü seyretmesi ani ödeme ve likidite ihtiyaçlarına karşı yüksek güvenlik marjı sağladığını gösterir.";
  }
  if (lower.includes("mevduat") && normCode.startsWith("2")) {
    return "Bankanın müşterilerinden topladığı ve vadesine göre geri ödemekle yükümlü olduğu ana fonlama kaynağıdır. İstikrarlı büyümesi bankaya duyulan güveni ve kredi verebilme kapasitesinin genişlediğini gösterir.";
  }
  if (lower.includes("takipteki krediler")) {
    return "Vadesi geçmiş ve tahsilatında gecikme yaşanan sorunlu kredi alacaklarının toplamıdır. Toplam kredilere oranının düşük kalması bankanın aktif kalitesinin ve risk yönetiminin güçlü olduğunu gösterir.";
  }
  if (lower.includes("krediler") && normCode.startsWith("1")) {
    return "Bankanın veya finans kurumunun bireysel ve ticari müşterilere kullandırdığı faiz getirili ana aktif portföyüdür. Enflasyonun üzerinde sağlıklı büyümesi kurumun pazar payını ve faiz geliri potansiyelini artırdığını gösterir.";
  }
  if (lower.includes("alınan krediler") || lower.includes("para piyasalarına borç")) {
    return "Kurumun yurt içi veya yurt dışı piyasalardan sağladığı sendikasyon, repo ve toptan fonlama borçlarıdır. Fonlama maliyetindeki değişimler doğrudan net faiz marjını ve kârlılığı etkiler.";
  }
  if (lower.includes("sermaye benzeri kredi")) {
    return "Bankanın sermaye yeterlilik rasyosunu desteklemek amacıyla ihraç ettiği uzun vadeli ikincil borçlanma araçlarıdır. Büyüme kapasitesini artırırken yüksek faiz maliyeti açısından dengeli izlenmelidir.";
  }
  if (lower.includes("net faiz gelir")) {
    return "Bankanın kredilerden ve menkul kıymetlerden kazandığı faiz gelirleri ile mevduat ve borçlara ödediği faiz giderleri arasındaki net farktır. Yükselmesi bankanın çekirdek kârlılığının ve faiz marjının güçlendiğini gösterir.";
  }
  if (lower.includes("faiz gelir")) {
    return "Kurumun kredi, tahvil ve para piyasası işlemlerinden elde ettiği toplam faiz kazancıdır. Faiz giderleriyle birlikte incelenerek net faiz marjının yönü analiz edilmelidir.";
  }
  if (lower.includes("faiz gider")) {
    return "Mevduat, repo ve kullanılan krediler için katlanılan toplam fonlama maliyetidir. Gelirlerden daha hızlı yükselmesi kâr marjı üzerinde baskı oluşturur.";
  }
  if (lower.includes("ücret ve komisyon")) {
    return "Kredi kartı, ödeme sistemleri ve bankacılık hizmetlerinden elde edilen veya ödenen komisyon tutarlarıdır. Net ücret ve komisyon gelirlerinin artması bankaya faiz dalgalanmalarından bağımsız kaliteli gelir sağlar.";
  }
  if (lower.includes("ticari kar") || lower.includes("kambiyo") || lower.includes("türev")) {
    return "Menkul kıymet alım-satımı, döviz işlemleri ve türev finansal sözleşmelerden doğan net kâr veya zarar etkisidir. Piyasa oynaklığına duyarlı olduğundan çekirdek faaliyet gelirlerinden ayrı değerlendirilmelidir.";
  }
  if (lower.includes("sigorta") && lower.includes("teknik")) {
    return "Sigorta şirketinin poliçe primleri, hasar ödemeleri ve teknik karşılıkları kapsamındaki çekirdek sigortacılık performans kalemidir. Teknik kârlılığın güçlü kalması şirketin yatırım gelirlerine bağımlı olmadan büyüdüğünü gösterir.";
  }
  if (lower.includes("reasürans")) {
    return "Sigorta şirketinin riskini paylaşmak üzere başka sigorta kurumlarına devrettiği veya devraldığı poliçe işlemleridir. Büyük hasar dönemlerinde şirketin sermayesini koruyan risk yönetimi mekanizmasını yansıtır.";
  }
  if (lower.includes("özkaynak") || lower.includes("özsermaye")) {
    return "Tüm borçlar düşüldükten sonra şirket ortaklarına kalan net defter değeridir. Düzenli yükselmesi şirketin kâr biriktirerek gerçek anlamda büyüdüğünü ve finansal sağlamlığının arttığını gösterir.";
  }
  if (lower.includes("ödenmiş sermaye")) {
    return "Ortaklar tarafından şirkete konulan ve ticaret sicilinde kayıtlı nominal sermaye tutarıdır. Sermaye artırımlarıyla yükselir ve hisse başına hesaplamalarda pay sayısının temelini oluşturur.";
  }
  if (lower.includes("yedekler") || lower.includes("yedekleri")) {
    return "Şirketin geçmiş dönem kârlarından dağıtmadan bünyesinde biriktirdiği yasal ve olağanüstü fonlardır. Artması şirketin kendi iç kaynaklarıyla büyüme ve olası riskleri karşılama gücünü gösterir.";
  }
  if (lower.includes("geçmiş yıllar kar")) {
    return "Önceki mali yıllardan devreden birikmiş net kâr veya zarar toplamıdır. Pozitif ve büyüyen seyri şirketin istikrarlı kâr biriktirdiğini gösterir.";
  }
  if (lower.includes("net dönem kar") || lower.includes("dönem net kar") || lower.includes("dönem kar")) {
    return "Tüm gelir, gider ve vergiler sonrası ilgili dönemde elde edilen nihai kâr veya zarar tutarıdır. İstikrarlı artışı şirket değerini ve temettü potansiyelini doğrudan destekler.";
  }
  if (lower.includes("vergi")) {
    return "Şirketin yasal kârı veya değerleme farkları üzerinden hesaplanan güncel ya da ertelenmiş vergi kalemidir. Net kâr üzerindeki vergi yükünü ve dönemler arası vergi etkisini analiz etmek için izlenir.";
  }
  if (lower.includes("karşılık") || lower.includes("değer düşüklüğü") || lower.includes("değer düşüş")) {
    return "Olası kredi, alacak, hasar veya yükümlülük risklerine karşı ihtiyatlı olarak ayrılan tutardır. Artması risklere karşı daha temkinli davranıldığını gösterir ancak dönem kârını aşağı yönlü etkiler.";
  }
  if (lower.includes("maddi duran") || lower.includes("maddi varlık") || lower.includes("gayrimenkul") || lower.includes("gayrımenkul")) {
    return "Kurumun sahip olduğu bina, arsa, tesis ve ekipmanların net defter değeridir. Artması uzun vadeli varlık tabanının yatırım veya değerleme yoluyla büyüdüğünü gösterir.";
  }
  if (lower.includes("maddi olmayan") || lower.includes("şerefiye") || lower.includes("haklar")) {
    return "Yazılım, lisans, marka ve satın alma kaynaklı fiziksel olmayan uzun vadeli varlıklardır. Teknoloji ve kurumsal altyapıya yapılan kalıcı yatırımları ifade eder.";
  }
  if (lower.includes("finansal varlık") || lower.includes("menkul değer") || lower.includes("borçlanma senedi") || lower.includes("tahvil")) {
    return "Kurumun yatırım, getiri veya alım-satım amacıyla portföyünde tuttuğu finansal enstrümanlardır. Portföy büyüklüğü ve faiz/piyasa getirilerine olan duyarlılığı gösterir.";
  }
  if (lower.includes("iştirak") || lower.includes("bağlı ortaklık") || lower.includes("müşterek")) {
    return "Kurumun sermayesine ortak olduğu iştirak ve bağlı şirketlerdeki payının değeridir. Artması grup ölçeğinin ve stratejik ortaklıkların büyüdüğünü gösterir.";
  }
  if (lower.includes("kiralama") || lower.includes("leasing")) {
    return "Finansal veya faaliyet kiralaması sözleşmelerinden doğan alacak ya da ödeme yükümlülükleridir. Kurumun kiralama hacmini ve vade yapısını takip etmek için kullanılır.";
  }
  if (lower.includes("faktoring")) {
    return "Ticari alacakların temlik edilmesi yoluyla yürütülen faktoring işlemlerinden doğan bakiye tutarıdır. İşlem hacmi ve tahsilat kalitesiyle birlikte değerlendirilmelidir.";
  }
  if (lower.includes("alacak")) {
    return "Kurumun faaliyetleri veya sözleşmeleri kapsamında karşı taraflardan tahsil etmeyi beklediği tutardır. Gelirlerle dengeli artması hacim büyümesini, aşırı şişmesi ise tahsilat baskısını işaret eder.";
  }
  if (lower.includes("borç") || lower.includes("yükümlülük")) {
    return "Kurumun karşı taraflara vadesi geldiğinde ödemekle yükümlü olduğu mali veya ticari kaynak tutarıdır. Özkaynaklar ve nakit varlıklarla kıyaslanarak finansal risk düzeyi kontrol edilmelidir.";
  }
  if (lower.includes("gider") || lower.includes("maliyet") || lower.includes("amortisman")) {
    return "Kurumun faaliyetlerini sürdürmek için dönem içinde katlandığı gider veya maliyet kalemidir. Gelirlere oranının düşmesi operasyonel verimliliğin ve kâr marjının arttığını gösterir.";
  }
  if (lower.includes("gelir") || lower.includes("satış") || lower.includes("hasılat") || lower.includes("prim")) {
    return "Kurumun faaliyetlerinden veya yatırımlarından ilgili dönemde elde ettiği gelir kalemidir. Enflasyonun üzerinde istikrarlı yükselmesi iş hacminin ve kârlılık potansiyelinin büyüdüğünü gösterir.";
  }

  // 3. Bölüm bazlı akıllı genel kapsama (hiçbir kalem boş kalmaz)
  if (normCode.startsWith("1")) {
    return "Bilançonun aktif (varlıklar) tarafında yer alan ve şirketin ekonomik değer taşıyan kaynaklarından birini gösteren resmi kalemdir. Düzenli yükselmesi varlık tabanının büyüdüğünü gösterir; toplam varlıklar içindeki payıyla değerlendirilmelidir.";
  }
  if (normCode.startsWith("2")) {
    return "Bilançonun pasif (kaynaklar) tarafında yer alan ve varlıkların hangi borç veya özsermaye kalemiyle finanse edildiğini gösteren resmi satırdır. Özkaynaklar ve nakit gücüyle dengeli seyretmesi finansal sağlık açısından önemlidir.";
  }
  if (normCode.startsWith("3")) {
    return "Gelir tablosunda şirketin ilgili dönemdeki kârlılık performansını doğrudan etkileyen resmi gelir veya gider kalemidir. Önceki çeyreklerle kıyaslanarak şirketin operasyonel ivmesi ve marj değişimi izlenmelidir.";
  }
  return "Nakit akışı ve mali dipnotlarda şirketin gerçek nakit hareketlerini veya risk profilini detaylandıran resmi finansal göstergedir. Dönemler arası değişimi kâr kalitesi ve finansal dayanıklılık analizinde referans alınmalıdır.";
}
