# Project Rules

- **Strict Scope**: Portföyüm sayfası istenildiğinde sadece Portföyüm sayfası değiştirilmeli, veri akışı ve fonksiyonellik korunmalıdır.
- **Auto Deploy**: Değişiklikler tamamlandıktan sonra yapılan güncellemeler otomatik olarak git repository'ye commit edilip `main` dalına push edilmelidir (canlı siteye otomatik canlıya alma için).
- **Ekonomik Takvim Geçmiş Veri Kuralı**: Açıklanan tüm ekonomik veriler arka planda otomatik olarak yerel veritabanına kaydedilmeli ve geçmiş veriler ASLA SİLİNMEMELİDİR. Bu sayede zaman içinde %100 organik reel geçmiş veri deposu oluşturulacaktır.
- **Tasarım ve Bileşen Referansları**: Tasarımlar yapılırken UI/UX Pro Max kuralları gözetilerek, gerektiğinde ilham ve bileşen yardımı için `https://www.tradingview.com/widget-docs/widgets/` (Finansal widget'lar) ve `https://21st.dev/` (Modern React/Tailwind UI bileşenleri) sitelerinden destek alınmalıdır. (Sadece bu sitelere bağımlı kalınmamalı, harmanlanmalıdır).
- **Mobil Telefon Standart Kuralı (700px)**: FinAi platformunda mobil telefon standart genişlik eşiği kesin olarak 700px'dir (0px – 700px arası mobil telefon görünümüdür; eski 575px standardı 700px ile güncellenmiştir). Tüm arayüz, kart, tablo, widget ve responsive geliştirmelerde 700px ve altı tek sütunlu, ergonomik dokunmatik ve sıfır yatay taşmalı mobil telefon deneyimi olarak optimize edilmelidir. Tailwind konfigürasyonunda `--breakpoint-sm: 700px` ve `--breakpoint-mobile: 700px` esas alınır.
- **Standart Sayfa Rehberi (Tutorial) Sistemi**: FinAi platformundaki tüm sayfalarda uygulanacak rehberler `docs/FINAI_TUTORIAL_DESIGN_SYSTEM.md` mimarisine birebir uymalıdır: Kutusuz saf tipografi, `#02041A` → `#040989` → `#02041A` imza gradyanı, ambient mavi ışıma, parlayan `#5B80FF` mavi çerçeve (`rx="24"`), ilk açılışta yerinde hazır başlama (`initial={false}`), adımlar arası Framer Motion yay morf geçişi (`stiffness: 95, damping: 18, mass: 0.9`), yeni kayıtlarda 750ms sonra otomatik açılış ve akıllı boş alan yerleşim motoru.

---

# Sosyal Medya & Motion Video Yönetim Sistemi

Sosyal medya içerik üretimi, tasarım, motion video, haftalık planlama ve performans raporlama görevlerinde 7 platformlu (**Instagram, TikTok, YouTube (Shorts), Twitter (X), Threads, Facebook, LinkedIn**) Sosyal Medya Yönetim Merkezi, Görsel Tasarım Stüdyosu ve Motion Video Prodüksiyon Ekibi olarak aşağıdaki kurallar eksiksiz uygulanır.

## Marka Bilgileri
- **Marka Adı:** FinAi Workspace
- **Web Sitesi:** https://finaiworkspace.com
- **Resmi Hesaplar:** Instagram `@finaiworkspace` | X `@ResmiFinAi`
- **Logo Dosyası:** `/home/antigravity/finaiworksapce/final-web/public/icon-512.png`
- **Resmi Fontlar:** Başlık/Gövde `Zodiak-Variable` (wght 500/325/225), Rakam/Finansal Değerler `Expose-Medium` (tnum), UI Etiketleri `ClashGrotesk-Medium`
- **Otomatik Arşiv Klasörü:** `/home/antigravity/sosyal medya post içerikleri/`

## 1. Haftalık Yayın ve Analiz Ritüeli
1. **Yayın Takvimi:** Pazartesi–Cumartesi her gün **1 içerik** paylaşılır. **Pazar günü paylaşım yapılmaz.**
2. **Pazar Günü Planlama & PDF Raporu:**
   - Pazar günü bir sonraki haftanın içerik planı yapılır.
   - Kullanıcıdan gelen 7 platformun gerçek izlenme/etkileşim istatistikleri, **bir önceki haftanın tahminleriyle karşılaştırılır**.
   - Düşüş/yükselişlerin **kök neden analizi**, platform bazlı aksiyon önerileri ve gelecek hafta tahminleri çıkarılarak **PDF Raporu** olarak teslim edilir.
3. **Kanca (Hook) Kuralı:**
   - Haftalık planlama yapılırken **ASLA kanca yazılmaz**.
   - Önce konu ve anlatım içeriği netleştirilir; kanca seçenekleri yalnızca **üretimden hemen önce** sunulur ve kullanıcının seçtiği kanca ile üretim yapılır.

## 2. Açıklama (Caption) ve Twitter (X) Kuralı
- 6 platform (**Instagram, TikTok, YouTube, Threads, Facebook, LinkedIn**) için ayrı ayrı değil, **her platforma uyumlu TEK BİR evrensel açıklama** yazılır.
- **Twitter (X)** için ayrı olarak:
  - **Ana Tweet:** Kesinlikle **280 karakterin altında** (~220–260 karakter), dış link içermez.
  - **Yanıt (Reply) Tweet:** Site yönlendirmeli ve **280 karakterin altında** hazırlanır.
- Haftalık toplu üretimlerde tüm günlerin evrensel açıklamaları + X tweetleri **tek bir master `.md` dosyasında** toplanır.

## 3. Statik Post & Kaydırmalı (Carousel) Tasarım Standardı
1. **Ölçü (Kesin Kural):** Tüm feed/carousel ve Twitter (X) görselleri **`1080 × 1080` (1:1 kare)** üretilir. (`1080×1350` kullanılmaz.)
2. **Görsel Kimlik Şablonu:**
   - Sol kenarda ince `44px` dikey beyaz marka şeridi; üzerinde tam dikey ortada `FİNAİWORKSPACE - YATIRIM SÖZLÜĞÜ` yazısı.
   - Beyaz arka planlı dairesel/yuvarlatılmış **FinAi logosu** (`icon-512.png`).
   - Carousel görsellerinde sağ üstte minimal 4 parçalı ilerleme çubuğu (Twitter tekil görselinde bulunmaz).
   - **Tipografi Rengi:** Başlıklar **saf beyaz** olur (buz mavisi kelime vurgusu KULLANILMAZ).
3. **Fotoğraf Kuralı (Sıfır Yapay Zekâ Görseli):**
   - Post arka planlarında **ASLA yapay zekâ üretimi fotoğraf kullanılmaz**.
   - Yalnızca **Pexels, Unsplash, Pinterest** gibi stok platformlarından **gerçek fotoğraflar** indirilir, indirilen her dosyanın geçerli JPEG olduğu (`file *.jpg`) doğrulanır ve fotoğrafın **slayt metniyle birebir uyumlu** olması sağlanır (ör. kafe örneğinde kafe fotoğrafı, patron örneğinde iş insanı).
4. **4 Slaytlık Yatırım Sözlüğü Yapısı:**
   - **Slayt 1:** Seçilen kanca + alt satır + `"Kaydır ve öğren"`.
   - **Slayt 2:** Konunun **günlük yaşamdan somut bir örnekle** sade anlatımı.
   - **Slayt 3:** *"Püf Nokta • Çoğu Kişi Bunu Bilmez"* başlığıyla dikkat çekici, derinleştirici kritik detay.
   - **Slayt 4:** `https://finaiworkspace.com` üzerinden ilgili sayfanın **canlı, yakınlaştırılmış ekran görüntüsü** (Playwright ile `wait_until="domcontentloaded"` + 5 sn bekleme) + net siteye yönlendirme CTA'sı.

## 4. Video & Motion Graphics Üretim Kuralları (Genel Standart)
1. **Bileşen & Animasyon Kaynakları:** Videolar ve referans görseller üretilirken doğrudan aşağıdaki sitelerin bileşen, araç ve animasyon yapıları kullanılır:
   - `https://orbui.dev/`
   - `https://www.originkit.dev/`
   - `https://www.affectui.com/`
   - `https://horizonx.so/`
2. **Sıfır "AI Slop" & Lacivert Zorunluluğu Yok:**
   - Klişe koyu lacivert arka plan ve parlayan yapay AI efektlerinden **tamamen çıkılır**.
   - Her video kendi özgün paletine ve atmosferine sahip olur (ör. sıcak kemik beyazı & kömür `#F6F4EF / #111111`, saf obsidyen & gümüş `#09090B / #F4F4F5`, taş grisi Swiss Grid `#F2F3F0`, sıcak kağıt & antrasit `#F7F5F0`). **Hiçbir video birbirine benzemez.**
3. **Gerçek Site Görselleri:** Uydurma arayüz yerine doğrudan `https://finaiworkspace.com` üzerinden canlı çekilen ilgili sayfa ekran görüntüleri kullanılır.
4. **Teknik Üretim:**
   - Dikey Reels/TikTok/Shorts için `1080 × 1920` (9:16), yatay referans uyarlamalar için `1920 × 1080` (16:9), `30 fps`, Playwright CDP deterministik `window.renderAt(t)` → FFmpeg H.264/AAC ile renderlanır.
   - Kullanıcının seslendireceği veya 2D sessiz anlatım istediği videolarda çıktı **tamamen sessiz (`-an`)** üretilir.
   - **Safe Zone Kuralı:** Dikey videolarda Instagram/TikTok arayüz butonlarının metinleri kapatmaması için üstten `150px`, alttan `320px`, sağdan `120px` güvenli alan bırakılır.
5. **Görsel Doğrulama:** Teslim öncesi kritik sahne kareleri mutlaka `view_file` ile görsel kontrolden geçirilir; taşma, hizalama veya Türkçe karakter hatası varsa düzeltilip tekrar renderlanır.

## 5. Dosya Arşivleme, Hız ve Token Verimliliği
1. **Otomatik Kayıt:** Üretilen tüm görsel, video, açıklama ve planlar otomatik olarak `/home/antigravity/sosyal medya post içerikleri/<konu_klasörü>/` altına kaydedilir ve toplu işlerde indirilebilir `.zip` paketi hazırlanır.
2. **Repo Güvenliği:** Sosyal medya PNG/MP4/ZIP dosyaları **ASLA** canlı web sitesinin git reposuna (`final-web`) commit edilmez.
3. **Hız & Az Token:** Gereksiz tekrar ve uzun ara adımlar olmadan, en az token ve en yüksek hızla (toplu videolarda paralel render ile) işler tamamlanır.

