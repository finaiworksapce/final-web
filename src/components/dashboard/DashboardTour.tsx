"use client";

import React, { useMemo, useCallback } from "react";
import { useUser } from "@/components/providers/UserProvider";
import { PageTour, type PageTourStep } from "@/components/tour/PageTour";

interface DashboardTourProps {
  hasActiveAssets: boolean;
  news?: any[];
  className?: string;
}

export function DashboardTour({ hasActiveAssets, className = "" }: DashboardTourProps) {
  const { isDataLoaded } = useUser();

  const stepsWithAssets: PageTourStep[] = useMemo(
    () => [
      {
        element: "#finai-widget-summary",
        title: "Portföyünün Finansal Nabzı",
        description:
          "Sahip olduğun tüm hisse senedi, fon ve nakit varlıklarının güncel toplam değerini tek bakışta buradan izleyebilirsin. Günlük kâr/zarar durumunu ve genel getiri oranını anlık olarak takip ederek portföyünün performansını ölçebilirsin. Detaylı varlık listene ve işlem geçmişine ulaşmak için kartlara tıklayabilirsin.",
        placement: "right",
      },
      {
        element: "#finai-widget-movers",
        title: "Portföy Öne Çıkanlar",
        description:
          "Portföyündeki hisselerden günün en çok yükselen ve en çok düşen ilk 5 hissesini tek bakışta takip edebilir, herhangi bir hisseye tıklayarak doğrudan detay sayfasına geçebilirsin.",
        placement: "left",
      },
      {
        element: "#finai-widget-agenda",
        title: "Günlük Ajanda & Kritik Gelişmeler",
        description:
          "Takvim sayfandaki bugün içerisinde açıklanacak önemli şirket ve ekonomi gelişmelerini senin için bu kısımda kısayol olarak özetler. Takip ettiğin şirketlerin bugünkü bilanço açıklamaları, temettü ödemeleri veya kritik KAP bildirimleri doğrudan bu karta düşer.",
        placement: "right",
      },
      {
        element: "#finai-widget-academy",
        title: "Finansal Okuryazarlık & Akademi",
        description:
          "Bütçe yönetiminden hisse senedi ve şirket ortaklığına uzanan adım adım interaktif eğitim haritandır. Her hafta yeni bir modülü tamamlayarak finansal okuryazarlığını geliştirebilir ve tasarruflarını bilinçli yatırımlara dönüştürmeyi öğrenebilirsin.",
        placement: "left",
      },
      {
        element: "#finai-widget-allocation",
        title: "Risk ve Varlık Dağılımı",
        description:
          "Portföyünün hisse, yatırım fonu, emtia ve nakit arasındaki oransal ağırlığını gösterir. Buradaki dağılım grafiği risk dengeni anında kontrol etmeni sağlar; kartın üzerine tıklayarak doğrudan detaylı Portföy sayfana geçebilirsin.",
        placement: "top",
      },
      {
        element: "#finai-widget-kap-feed",
        title: "Canlı KAP Akışı & Favori Takip",
        description:
          "Borsa İstanbul şirketlerinin resmi KAP bildirimlerini canlı olarak buradan izleyebilir, portföyündeki veya favorilere eklediğin hisselerin kritik açıklamalarını anında okuyabilirsin.",
        placement: "top",
      },
      {
        element: "#finai-widget-news",
        title: "Doğrulanmış Ekonomi ve Borsa Gündemi",
        description:
          "Borsa İstanbul, şirketler ve makroekonomiye dair en güncel haber akışını filtreleyerek sana sunar. Spekülasyonlardan uzak, doğrudan şirket KAP açıklamalarına ve resmi verilere dayalı haberlerle piyasayı ilk elden takip edebilirsin.",
        placement: "top",
      },
    ],
    []
  );

  const stepsWithoutAssets: PageTourStep[] = useMemo(
    () => [
      {
        element: "#finai-widget-sample-portfolio",
        title: "Model Portföy Rehberi",
        description:
          "Henüz portföyüne varlık eklemediysen, FinAi uzmanları ve algoritmaları tarafından dengeli biçimde hazırlanmış BIST model portföyünü buradan inceleyebilirsin. Risk dağılımı yapılmış örnek bir sepetin nasıl kurgulandığını görerek kendi portföyün için ilham alabilirsin.",
        placement: "right",
      },
      {
        element: "#finai-widget-academy",
        title: "Finansal Okuryazarlık & Akademi",
        description:
          "Bütçe yönetiminden hisse senedi ve şirket ortaklığına uzanan adım adım interaktif eğitim haritandır. Her hafta yeni bir modülü tamamlayarak finansal okuryazarlığını geliştirebilirsin.",
        placement: "bottom",
      },
      {
        element: "#finai-widget-kap-feed",
        title: "Canlı KAP Akışı & Favori Takip",
        description:
          "Borsa İstanbul şirketlerinin resmi KAP bildirimlerini canlı olarak buradan izleyebilir, takip ettiğin hisselerin kritik açıklamalarını anında okuyabilirsin.",
        placement: "right",
      },
      {
        element: "#finai-widget-agenda",
        title: "Günlük Ajanda & Kritik Gelişmeler",
        description:
          "Takvim sayfandaki bugün içerisinde açıklanacak önemli şirket ve ekonomi gelişmelerini senin için kısayol olarak özetler.",
        placement: "left",
      },
      {
        element: "#finai-widget-news",
        title: "Doğrulanmış Ekonomi ve Borsa Gündemi",
        description:
          "Borsa İstanbul, şirketler ve makroekonomiye dair en güncel haber akışını filtreleyerek sana sunar.",
        placement: "top",
      },
    ],
    []
  );

  const resolveSteps = useCallback(() => {
    if (typeof document !== "undefined") {
      if (document.querySelector("#finai-widget-summary")) {
        return stepsWithAssets;
      }
      if (document.querySelector("#finai-widget-sample-portfolio")) {
        return stepsWithoutAssets;
      }
    }
    return hasActiveAssets ? stepsWithAssets : stepsWithoutAssets;
  }, [hasActiveAssets, stepsWithAssets, stepsWithoutAssets]);

  return (
    <PageTour
      pageKey="dashboard"
      steps={hasActiveAssets ? stepsWithAssets : stepsWithoutAssets}
      resolveSteps={resolveSteps}
      ready={isDataLoaded}
      triggerId="finai-dashboard-tour-trigger"
      className={className}
    />
  );
}
