"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import {
  Home,
  PieChart,
  Settings,
  LogOut,
  Bell,
  User,
  FileText,
  Newspaper,
  LayoutGrid,
  ChevronDown,
  Calendar,
  Coins,
  X,
  History,
  Globe,
  Building2,
  Sparkles,
  GraduationCap,
  Rocket,
  Layers,
  Search,
  Menu,
  Star,
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useUser } from "@/components/providers/UserProvider";
import { FinAiLogo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GlobalSearch } from "@/components/GlobalSearch";
import {
  NavHomeEmblem,
  NavPortfolioEmblem,
  NavFavoritesEmblem,
  NavAcademyEmblem,
  NavStocksEmblem,
  NavSectorsEmblem,
  NavCalendarEmblem,
  NavNewsEmblem,
  NavKapEmblem,
  NavNotificationsEmblem,
  NavSettingsEmblem,
} from "@/components/layout/SidebarNavIcons";

export interface DashboardChromeProps {
  children: React.ReactNode;
  /** True on private /dashboard/* routes (redirects to /login when logged out). False inside AdaptiveAppShell. */
  requireAuth?: boolean;
  /** Hide top header bar and FinancialTicker (used on stock detail pages that have their own dedicated chrome). */
  hideTopBar?: boolean;
}

export function DashboardChrome({
  children,
  requireAuth = true,
  hideTopBar = false,
}: DashboardChromeProps) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  const currentType = searchParams
    ? searchParams.get("type") || searchParams.get("focus")
    : null;

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
  const [isPortfolioExpanded, setIsPortfolioExpanded] = useState(() =>
    pathname.startsWith("/dashboard/portfolio") ||
    pathname.startsWith("/dashboard/report") ||
    pathname.startsWith("/dashboard/sample-portfolio") ||
    pathname.startsWith("/dashboard/ornek-portfoy") ||
    pathname.startsWith("/ornek-portfoy")
  );
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(() =>
    pathname.startsWith("/takvim") ||
    pathname.startsWith("/dashboard/calendar") ||
    pathname.startsWith("/dashboard/economic-calendar")
  );
  const [isNewsExpanded, setIsNewsExpanded] = useState(() =>
    pathname.startsWith("/haberler") ||
    pathname.startsWith("/dashboard/news") ||
    pathname.startsWith("/kap-haberleri")
  );
  const profileRef = useRef<HTMLDivElement>(null);
  const desktopSidebarRef = useRef<HTMLElement>(null);
  const tabletToggleRef = useRef<HTMLButtonElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const mobileSearchModalRef = useRef<HTMLDivElement>(null);
  const suppressHoverUntilLeaveRef = useRef(false);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeDesktopSidebar = (suppressHover = false) => {
    if (suppressHover) {
      suppressHoverUntilLeaveRef.current = true;
    }
    setIsDesktopSidebarOpen(false);
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      if (desktopSidebarRef.current?.contains(document.activeElement)) {
        document.activeElement.blur();
      }
    }
  };

  useEffect(() => {
    if (isMobileMenuOpen) {
      const timer = setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isMobileMenuOpen]);

  const handleCloseMobileMenu = () => {
    setIsMobileMenuOpen(false);
    hamburgerRef.current?.focus();
  };

  useEffect(() => {
    if (!isMobileMenuOpen && !isMobileSearchOpen) return;

    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyPaddingRight = body.style.paddingRight;

    const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
    if (scrollbarWidth > 0) {
      const computedPadding = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
    }

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";

    const lockedScrollY = window.scrollY;

    const canScrollWithinOverlay = (target: EventTarget | null, deltaY: number): boolean => {
      const container = isMobileSearchOpen
        ? mobileSearchModalRef.current
        : mobileDrawerRef.current;
      if (!container || !(target instanceof Node) || !container.contains(target)) {
        return false;
      }

      let el: Element | null = target instanceof Element ? target : target.parentElement;
      while (el && el !== container.parentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight + 1
        ) {
          if (deltaY < 0 && el.scrollTop > 0) return true;
          if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
          return false;
        }
        el = el.parentElement;
      }
      return false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (canScrollWithinOverlay(e.target, e.deltaY)) return;
      e.preventDefault();
    };

    let lastTouchY: number | null = null;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        e.preventDefault();
        return;
      }
      const currentY = e.touches[0].clientY;
      const deltaY = lastTouchY !== null ? lastTouchY - currentY : 0;
      lastTouchY = currentY;
      if (canScrollWithinOverlay(e.target, deltaY)) return;
      if (Math.abs(deltaY) >= 1) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = () => {
      lastTouchY = null;
    };

    const handleScrollPin = () => {
      if (Math.abs(window.scrollY - lockedScrollY) > 1) {
        window.scrollTo({ top: lockedScrollY, behavior: "instant" as ScrollBehavior });
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    window.addEventListener("scroll", handleScrollPin, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
      window.removeEventListener("scroll", handleScrollPin);
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [isMobileMenuOpen, isMobileSearchOpen]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMobileSearchOpen(false);
    setIsProfileOpen(false);
    closeDesktopSidebar(true);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleOpenMobileSearch() {
      setIsMobileMenuOpen(false);
      setIsProfileOpen(false);
      setIsMobileSearchOpen(true);
    }
    window.addEventListener("finai:open-mobile-search", handleOpenMobileSearch);
    return () => window.removeEventListener("finai:open-mobile-search", handleOpenMobileSearch);
  }, []);

  useEffect(() => {
    if (
      pathname.startsWith("/dashboard/portfolio") ||
      pathname.startsWith("/dashboard/report") ||
      pathname.startsWith("/dashboard/sample-portfolio") ||
      pathname.startsWith("/dashboard/ornek-portfoy") ||
      pathname.startsWith("/ornek-portfoy")
    ) {
      setIsPortfolioExpanded(true);
      setIsCalendarExpanded(false);
      setIsNewsExpanded(false);
    } else if (
      pathname.startsWith("/takvim") ||
      pathname.startsWith("/dashboard/calendar") ||
      pathname.startsWith("/dashboard/economic-calendar")
    ) {
      setIsCalendarExpanded(true);
      setIsPortfolioExpanded(false);
      setIsNewsExpanded(false);
    } else if (
      pathname.startsWith("/haberler") ||
      pathname.startsWith("/dashboard/news") ||
      pathname.startsWith("/kap-haberleri")
    ) {
      setIsNewsExpanded(true);
      setIsPortfolioExpanded(false);
      setIsCalendarExpanded(false);
    } else {
      setIsPortfolioExpanded(false);
      setIsCalendarExpanded(false);
      setIsNewsExpanded(false);
    }
  }, [pathname]);

  const { isAuthenticated, authState, userName, avatarUrl, isDataLoaded } = useUser();

  const isDev = process.env.NODE_ENV === "development";
  const isMock =
    isDev ||
    (typeof window !== "undefined" &&
      window.location.href.includes("mockUser=true"));
  const shouldRedirectToLogin =
    requireAuth && !isMock && authState === "UNAUTHENTICATED" && isAuthenticated === false;

  useEffect(() => {
    if (!shouldRedirectToLogin) return;
    const queryString = searchParams?.toString();
    const targetPath = queryString ? `${pathname}?${queryString}` : pathname;
    const nextParam =
      targetPath && targetPath.startsWith("/") && !targetPath.startsWith("/login")
        ? `?next=${encodeURIComponent(targetPath)}`
        : "";
    router.replace(`/login${nextParam}`);
  }, [shouldRedirectToLogin, pathname, searchParams, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (
        desktopSidebarRef.current &&
        !desktopSidebarRef.current.contains(event.target as Node) &&
        !tabletToggleRef.current?.contains(event.target as Node)
      ) {
        closeDesktopSidebar(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        setIsMobileSearchOpen(false);
        setIsProfileOpen(false);
        closeDesktopSidebar(false);
        hamburgerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (requireAuth) {
    if (shouldRedirectToLogin) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#040989]"></div>
        </div>
      );
    }

    if (
      !isMock &&
      (authState === "INITIALIZING" ||
        isAuthenticated === null ||
        (isAuthenticated === true && !isDataLoaded))
    ) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }
  }

  const portfolioSubItems = [
    {
      label: "Portföy Tablosu",
      href: "/dashboard/portfolio",
      isSubActive: pathname === "/dashboard/portfolio",
      icon: PieChart,
    },
    {
      label: "Aylık Özet",
      href: "/dashboard/report",
      isSubActive: pathname.startsWith("/dashboard/report"),
      icon: FileText,
    },
    {
      label: "Örnek Portföy",
      href: "/ornek-portfoy",
      isSubActive:
        pathname.startsWith("/ornek-portfoy") ||
        pathname.startsWith("/dashboard/sample-portfolio") ||
        pathname.startsWith("/dashboard/ornek-portfoy"),
      icon: Sparkles,
    },
    {
      label: "İşlem Geçmişi",
      href: "/dashboard/portfolio/transactions",
      isSubActive: pathname.startsWith("/dashboard/portfolio/transactions"),
      icon: History,
    },
  ];

  const calendarSubItems = [
    {
      label: "Genel Takvim",
      href: "/takvim",
      isSubActive:
        pathname === "/takvim" ||
        (pathname === "/dashboard/calendar" && (!currentType || currentType === "all")),
      icon: Calendar,
    },
    {
      label: "Ekonomik Takvim",
      href: "/takvim/ekonomi",
      isSubActive:
        pathname === "/takvim/ekonomi" ||
        (pathname === "/dashboard/calendar" && currentType === "economic") ||
        pathname.startsWith("/dashboard/economic-calendar"),
      icon: Globe,
    },
    {
      label: "Temettü Takvimi",
      href: "/takvim/temettu",
      isSubActive:
        pathname === "/takvim/temettu" ||
        (pathname === "/dashboard/calendar" &&
          (currentType === "dividend" ||
            currentType === "dividends" ||
            currentType === "temettu")),
      icon: Coins,
    },
    {
      label: "Bilanço Takvimi",
      href: "/takvim/bilanco",
      isSubActive:
        pathname === "/takvim/bilanco" ||
        (pathname === "/dashboard/calendar" &&
          (currentType === "earnings" ||
            currentType === "earning" ||
            currentType === "bilanco")),
      icon: Building2,
    },
    {
      label: "Halka Arz Takvimi",
      href: "/takvim/halka-arz",
      isSubActive:
        pathname === "/takvim/halka-arz" ||
        (pathname === "/dashboard/calendar" &&
          (currentType === "ipo" || currentType === "halka-arz")),
      icon: Rocket,
    },
  ];

  const newsSubItems = [
    {
      label: "Tüm Haberler",
      href: "/haberler",
      isSubActive:
        pathname.startsWith("/haberler") || pathname.startsWith("/dashboard/news"),
      icon: Newspaper,
    },
    {
      label: "KAP Akışı",
      href: "/kap-haberleri",
      isSubActive: pathname.startsWith("/kap-haberleri"),
      icon: NavKapEmblem,
    },
  ];

  const menuItems = [
    {
      icon: NavHomeEmblem,
      label: "Ana Sayfa",
      href: "/dashboard",
      isActive: pathname === "/dashboard",
    },
    {
      icon: NavPortfolioEmblem,
      label: "Portföyüm",
      href: "/dashboard/portfolio",
      isActive:
        pathname.startsWith("/dashboard/portfolio") ||
        pathname.startsWith("/dashboard/report") ||
        pathname.startsWith("/dashboard/sample-portfolio") ||
        pathname.startsWith("/dashboard/ornek-portfoy") ||
        pathname.startsWith("/ornek-portfoy"),
      subItems: portfolioSubItems,
      isExpanded: isPortfolioExpanded,
      toggleExpand: () => setIsPortfolioExpanded((prev) => !prev),
    },
    {
      icon: NavFavoritesEmblem,
      label: "Favorilerim",
      href: "/dashboard/favoriler",
      isActive: pathname.startsWith("/dashboard/favoriler"),
    },
    {
      icon: NavAcademyEmblem,
      label: "FinAi Akademi",
      href: "/akademi",
      isActive:
        pathname.startsWith("/akademi") ||
        pathname.startsWith("/dashboard/akademi") ||
        pathname.startsWith("/dashboard/academy"),
    },
    {
      icon: NavStocksEmblem,
      label: "Hisseler",
      href: "/varlik",
      isActive:
        pathname === "/varlik" ||
        (pathname.startsWith("/varlik/") && !pathname.startsWith("/varlik/sektor")) ||
        pathname === "/dashboard/data" ||
        pathname.startsWith("/dashboard/varlik"),
    },
    {
      icon: NavSectorsEmblem,
      label: "Sektörler",
      href: "/sektorler",
      isActive:
        pathname === "/sektorler" ||
        pathname.startsWith("/sektorler/") ||
        pathname.startsWith("/varlik/sektor"),
    },
    {
      icon: NavCalendarEmblem,
      label: "Takvim",
      href: "/takvim",
      isActive:
        pathname.startsWith("/takvim") ||
        pathname.startsWith("/dashboard/calendar") ||
        pathname.startsWith("/dashboard/economic-calendar"),
      subItems: calendarSubItems,
      isExpanded: isCalendarExpanded,
      toggleExpand: () => setIsCalendarExpanded((prev) => !prev),
    },
    {
      icon: NavNewsEmblem,
      label: "Haberler",
      href: "/haberler",
      isActive:
        pathname.startsWith("/haberler") ||
        pathname.startsWith("/dashboard/news") ||
        pathname.startsWith("/kap-haberleri"),
      subItems: newsSubItems,
      isExpanded: isNewsExpanded,
      toggleExpand: () => setIsNewsExpanded((prev) => !prev),
    },
    {
      icon: NavNotificationsEmblem,
      label: "Bildirimler",
      href: "/dashboard/notifications",
      isActive: pathname.startsWith("/dashboard/notifications"),
    },
    {
      icon: NavSettingsEmblem,
      label: "Ayarlar",
      href: "/dashboard/settings",
      isActive:
        pathname.startsWith("/dashboard/settings") ||
        pathname.startsWith("/dashboard/account"),
    },
  ];

  return (
    <div className="min-h-screen flex relative selection:bg-blue-500/30 font-sans bg-[#F5F7FA] dark:bg-[#02041A] overflow-x-clip">
      <div className="relative z-10 w-full flex mx-auto max-w-[2560px] overflow-x-clip min-h-screen">
        <div className="flex-1 flex bg-transparent min-w-0">
          <div
            className="hidden md:block w-24 shrink-0 pointer-events-none"
            aria-hidden="true"
          />

          <aside
            ref={desktopSidebarRef}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse" && !suppressHoverUntilLeaveRef.current) {
                setIsDesktopSidebarOpen(true);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") {
                suppressHoverUntilLeaveRef.current = false;
                setIsDesktopSidebarOpen(false);
              }
            }}
            className={`hidden md:flex fixed top-0 left-0 h-[100dvh] ${
              isDesktopSidebarOpen ? "w-80" : "w-24"
            } z-50 border-r border-[#0E1E38]/30 finai-brand-navy-gradient shadow-xl md:shadow-2xl flex-col transition-[width,box-shadow] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none overflow-hidden pointer-events-auto`}
          >
            <div className="absolute inset-0 finai-brand-navy-sheen pointer-events-none z-0" />

            <div className="p-3 md:px-4 md:py-4 flex items-center justify-between gap-2 h-14 md:h-20 shrink-0 border-b border-white/10 relative z-10 bg-transparent transition-[background-color,border-color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden">
              <div
                className={`absolute -top-10 -right-10 w-28 h-28 bg-white/10 rounded-full blur-2xl pointer-events-none transition-opacity duration-250 ${
                  isDesktopSidebarOpen ? "opacity-100" : "opacity-0"
                }`}
              />
              <div
                className={`absolute -bottom-10 -left-10 w-28 h-28 bg-blue-400/15 rounded-full blur-2xl pointer-events-none transition-opacity duration-250 ${
                  isDesktopSidebarOpen ? "opacity-100" : "opacity-0"
                }`}
              />

              <Link
                href="/"
                onClick={() => closeDesktopSidebar(true)}
                className="flex items-center justify-start gap-3 flex-1 min-w-0 overflow-hidden group/logo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-xl relative z-10"
              >
                <FinAiLogo
                  showText={false}
                  className="h-8 w-8 md:h-10 md:w-10 shrink-0 transition-opacity duration-200 motion-reduce:transition-none drop-shadow-sm"
                />
                <span
                  className={`text-lg md:text-xl clash-title tracking-tight text-white transition-[opacity,transform] duration-200 ease-out whitespace-nowrap hidden md:inline-block motion-reduce:transition-none ${
                    isDesktopSidebarOpen
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 -translate-x-1.5 pointer-events-none"
                  }`}
                >
                  FinAi Workspace
                </span>
              </Link>
            </div>

            <nav className="flex-1 min-h-0 px-2 md:px-3 py-3 md:py-4 space-y-1.5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden relative z-10">
              {menuItems.map((item, idx) => {
                const isActive = item.isActive;

                if (item.subItems) {
                  return (
                    <div key={idx} className="space-y-1">
                      <div
                        className={`flex items-center justify-between px-3 md:px-3.5 py-2.5 md:py-3 text-sm font-semibold rounded-xl md:rounded-2xl transition-[background-color,color,box-shadow] duration-180 ease-out overflow-hidden whitespace-nowrap h-11 md:h-12 relative group/nav motion-reduce:transition-none ${
                          isActive
                            ? "text-[#040989] bg-white shadow-sm font-normal"
                            : "text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                        }`}
                      >
                        <Link
                          href={item.href}
                          onClick={(e) => {
                            if (!isDesktopSidebarOpen) {
                              e.preventDefault();
                              suppressHoverUntilLeaveRef.current = false;
                              setIsDesktopSidebarOpen(true);
                              if (!item.isExpanded && item.toggleExpand) {
                                item.toggleExpand();
                              }
                              return;
                            }
                            if (pathname === item.href && item.toggleExpand) {
                              e.preventDefault();
                              item.toggleExpand();
                              return;
                            }
                            closeDesktopSidebar(true);
                          }}
                          className="flex items-center justify-start flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg"
                        >
                          <item.icon
                            className={`w-5 h-5 flex-shrink-0 transition-colors duration-150 ${
                              isActive ? "text-[#040989]" : "text-white/80"
                            }`}
                          />
                          <span
                            className={`transition-[opacity,transform] duration-200 ease-out ml-2 md:ml-3 uppercase tracking-tight md:tracking-wider text-[10px] md:text-[11px] truncate clash-subtitle hidden md:inline-block motion-reduce:transition-none ${
                              isDesktopSidebarOpen
                                ? "opacity-100 translate-x-0"
                                : "opacity-0 -translate-x-1 pointer-events-none"
                            }`}
                          >
                            {item.label}
                          </span>
                        </Link>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setIsDesktopSidebarOpen(true);
                            if (item.toggleExpand) item.toggleExpand();
                          }}
                          aria-expanded={item.isExpanded}
                          aria-controls={
                            item.label.includes("Portföy")
                              ? "submenu-portfolio"
                              : `submenu-${item.label.toLowerCase()}`
                          }
                          aria-label={`${item.label} alt menüsünü ${
                            item.isExpanded ? "kapat" : "aç"
                          }`}
                          title={`${item.label} alt menüsünü ${
                            item.isExpanded ? "kapat" : "aç"
                          }`}
                          className={`${
                            isDesktopSidebarOpen ? "flex" : "hidden"
                          } transition-colors duration-150 p-1.5 rounded-xl items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 ${
                            isActive
                              ? "hover:bg-slate-100 text-[#040989] focus-visible:ring-[#040989]/40"
                              : "hover:bg-white/10 text-white/60 hover:text-white"
                          }`}
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                              item.isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {item.isExpanded && isDesktopSidebarOpen && (
                          <motion.div
                            id={
                              item.label.includes("Portföy")
                                ? "submenu-portfolio"
                                : `submenu-${item.label.toLowerCase()}`
                            }
                            role="region"
                            aria-label={`${item.label} alt menüsü`}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="ml-6 pl-3 border-l-2 border-white/20 space-y-1 py-1 overflow-hidden block"
                          >
                            {item.subItems.map((sub, sIdx) => {
                              const SubIcon = sub.icon;
                              return (
                                <Link
                                  key={sIdx}
                                  href={sub.href}
                                  onClick={() => closeDesktopSidebar(true)}
                                  className={`flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 ${
                                    sub.isSubActive
                                      ? "bg-[#004BFA] text-[#F5F7FA] shadow-md shadow-[#004BFA]/30 font-normal"
                                      : "text-white/80 hover:bg-white/10 hover:text-white"
                                  }`}
                                >
                                  <SubIcon
                                    className={`w-3.5 h-3.5 flex-shrink-0 transition-colors duration-150 ${
                                      sub.isSubActive ? "text-white" : "text-white/70"
                                    }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <Link
                    key={idx}
                    href={item.href}
                    onClick={() => closeDesktopSidebar(true)}
                    className={`flex items-center justify-start px-3 md:px-4 py-2.5 md:py-3 text-sm font-semibold rounded-xl md:rounded-2xl transition-[background-color,color,box-shadow] duration-180 ease-out overflow-hidden whitespace-nowrap h-11 md:h-12 relative group/nav focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 motion-reduce:transition-none ${
                      isActive
                        ? "text-[#040989] bg-white shadow-sm font-normal"
                        : "text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                    }`}
                  >
                    <item.icon
                      className={`w-5 h-5 flex-shrink-0 transition-colors duration-150 ${
                        isActive ? "text-[#040989]" : "text-white/80"
                      }`}
                    />
                    <span
                      className={`transition-[opacity,transform] duration-200 ease-out ml-2 md:ml-3 uppercase tracking-tight md:tracking-wider text-[10px] md:text-[11px] truncate clash-subtitle hidden md:inline-block motion-reduce:transition-none ${
                        isDesktopSidebarOpen
                          ? "opacity-100 translate-x-0"
                          : "opacity-0 -translate-x-1 pointer-events-none"
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-3 md:px-4 md:py-3 border-t border-[#0E1E38]/20 shrink-0 relative z-10 bg-transparent mt-auto">
              <button
                onClick={() => {
                  closeDesktopSidebar(true);
                  handleLogout();
                }}
                className="flex items-center justify-start px-3 md:px-4 py-2.5 md:py-3 text-sm font-bold text-white/70 hover:text-rose-400 hover:bg-white/10 rounded-xl transition-colors duration-180 overflow-hidden whitespace-nowrap h-11 md:h-12 w-full text-left group/out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 motion-reduce:transition-none"
              >
                <LogOut className="w-5 h-5 flex-shrink-0 transition-colors duration-150" />
                <span
                  className={`transition-[opacity,transform] duration-200 ease-out ml-2 md:ml-3 uppercase tracking-tight md:tracking-wider text-[9px] md:text-[11px] truncate hidden md:inline-block motion-reduce:transition-none ${
                    isDesktopSidebarOpen
                      ? "opacity-100 translate-x-0"
                      : "opacity-0 -translate-x-1 pointer-events-none"
                  }`}
                >
                  Çıkış Yap
                </span>
              </button>
            </div>
          </aside>

          <main className="flex-1 relative flex flex-col min-w-0 bg-transparent overflow-x-clip">
            {!hideTopBar && (
            <header
              className={`border-b border-[#D6E4FF]/50 px-3 md:px-6 sticky top-0 ${
                isProfileOpen ? "z-[60]" : "z-40"
              } bg-white/90 dark:bg-[#050B1E]/90 backdrop-blur-xl flex-shrink-0 pt-[env(safe-area-inset-top,0px)] md:pt-0 transition-none`}
            >
              <div className="h-14 md:h-16 w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  ref={tabletToggleRef}
                  type="button"
                  onClick={() => {
                    if (isDesktopSidebarOpen) {
                      closeDesktopSidebar(true);
                    } else {
                      suppressHoverUntilLeaveRef.current = false;
                      setIsDesktopSidebarOpen(true);
                    }
                  }}
                  aria-label={isDesktopSidebarOpen ? "Menüyü kapat" : "Menüyü tam aç"}
                  aria-expanded={isDesktopSidebarOpen}
                  title={isDesktopSidebarOpen ? "Menüyü kapat" : "Menüyü tam aç"}
                  className="hidden md:flex lg:hidden [@media(hover:none)]:md:flex w-9 h-9 items-center justify-center rounded-xl border border-[#D6E4FF]/80 dark:border-white/15 bg-[#F5F7FA]/80 dark:bg-white/5 text-[#040989] dark:text-[#F5F7FA] hover:bg-[#D6E4FF]/40 active:scale-95 transition-all shrink-0 cursor-pointer"
                >
                  {isDesktopSidebarOpen ? (
                    <PanelLeftClose className="w-4 h-4" />
                  ) : (
                    <PanelLeftOpen className="w-4 h-4" />
                  )}
                </button>
                <Link
                  href="/dashboard"
                  className="md:hidden flex items-center gap-2 min-w-0"
                  aria-label="FinAi Ana Sayfa"
                >
                  <FinAiLogo showText={false} className="h-7 w-7 shrink-0" />
                  <span className="text-xs clash-title font-medium text-[#040989] dark:text-[#F5F7FA] tracking-tight truncate">
                    FinAi
                  </span>
                </Link>
                <span className="hidden md:inline-block text-[11px] clash-subtitle text-[#040989] dark:text-slate-200 tracking-[0.2em] uppercase opacity-80 select-none truncate">
                  FinAi Workspace
                </span>
              </div>

              <div className="flex items-center gap-1 md:gap-4 shrink-0">
                <div className="hidden md:block">
                  <GlobalSearch className="w-56 lg:w-80" />
                </div>

                <div className="hidden md:flex">
                  <ThemeToggle />
                </div>

                <Link
                  href="/dashboard/notifications"
                  aria-label="Bildirimler"
                  className="md:hidden w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#040989] dark:text-[#F5F7FA] active:scale-95 transition-transform"
                >
                  <Bell className="w-5 h-5" />
                </Link>

                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    aria-label="Kullanıcı Profili ve Ayarlar"
                    aria-expanded={isProfileOpen}
                    aria-controls="profile-dropdown-menu"
                    aria-haspopup="true"
                    className="w-11 h-11 md:w-8 md:h-8 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 focus-visible:ring-offset-2"
                  >
                    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[#040989] clash-subtitle hover:bg-slate-200 border border-slate-200 transition-colors duration-150 overflow-hidden text-xs">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt="Profil"
                          className="w-full h-full object-cover"
                        />
                      ) : userName ? (
                        userName.charAt(0).toUpperCase()
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {isProfileOpen && (
                    <div
                      id="profile-dropdown-menu"
                      role="menu"
                      aria-label="Kullanıcı Menüsü"
                      className="absolute right-0 mt-3 w-56 bg-white border border-[#0a192f]/10 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150 origin-top-right focus:outline-none"
                    >
                      <div className="px-4 py-2 border-b border-[#D6E4FF]/50 mb-1">
                        <p className="text-xs font-bold text-[#0a192f]">
                          {userName || "Kullanıcı"}
                        </p>
                      </div>
                      <div className="py-1">
                        <Link
                          href="/dashboard/settings"
                          onClick={() => setIsProfileOpen(false)}
                          role="menuitem"
                          className="w-full text-left px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 hover:text-[#0a192f] flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20"
                        >
                          <Settings className="w-4 h-4" />
                          Kullanıcı Ayarları
                        </Link>
                      </div>
                      <div className="border-t border-[#D6E4FF]/50 mt-1 py-1">
                        <button
                          onClick={() => {
                            setIsProfileOpen(false);
                            handleLogout();
                          }}
                          role="menuitem"
                          className="w-full text-left px-4 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                        >
                          <LogOut className="w-4 h-4" />
                          Çıkış Yap
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </div>
            </header>
            )}

            <AnimatePresence>
              {isMobileMenuOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    onClick={handleCloseMobileMenu}
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[70] md:hidden touch-none overscroll-none"
                  />

                  <motion.div
                    ref={mobileDrawerRef}
                    id="mobile-nav-drawer"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Mobil Gezinme Menüsü"
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%" }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="fixed inset-y-0 left-0 w-[min(320px,86vw)] h-[100dvh] max-h-[100dvh] bg-white text-[#040989] shadow-2xl z-[80] flex flex-col md:hidden border-r border-slate-200/80 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] overflow-hidden overscroll-none"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#040989]/[0.04] via-[#040989]/[0.01] to-transparent pointer-events-none z-0" />

                    <div className="flex items-center justify-between p-4 border-b border-white/10 bg-gradient-to-r from-[#02041A] to-[#040989] relative overflow-hidden flex-shrink-0 text-white z-10">
                      <div className="absolute -top-8 -right-8 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />

                      <Link
                        href="/"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2.5 relative z-10"
                      >
                        <FinAiLogo
                          showText={false}
                          className="h-7 w-7 shrink-0 brightness-110"
                        />
                        <span className="text-base font-normal text-white tracking-tight">
                          FinAi Workspace
                        </span>
                      </Link>
                      <button
                        ref={closeButtonRef}
                        onClick={handleCloseMobileMenu}
                        className="w-10 h-10 min-w-[40px] min-h-[40px] flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors duration-150 active:scale-95 relative z-10"
                        aria-label="Menüyü kapat"
                      >
                        <X className="w-5 h-5 text-white" />
                      </button>
                    </div>

                    <div className="flex-1 flex flex-col p-4 overflow-hidden relative z-10">
                      <div className="mb-3 flex-shrink-0">
                        <GlobalSearch onSelect={() => setIsMobileMenuOpen(false)} />
                      </div>

                      <nav
                        className="flex-1 py-1 space-y-1 overflow-y-auto overscroll-contain touch-pan-y [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                        aria-label="Mobil Ana Menü"
                      >
                        {menuItems.map((item, idx) => {
                          const isActive = item.isActive;
                          const ItemIcon = item.icon;

                          if (item.subItems) {
                            const submenuId = item.label.includes("Portföy")
                              ? "mobile-portfolio-submenu"
                              : item.label.includes("Takvim")
                                ? "mobile-calendar-submenu"
                                : "mobile-news-submenu";
                            return (
                              <div key={idx} className="space-y-0.5">
                                <div
                                  className={`flex items-center justify-between px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-[background-color,color,box-shadow] duration-180 ease-out motion-reduce:transition-none ${
                                    isActive
                                      ? "text-[#040989] bg-white shadow-sm font-normal"
                                      : "text-slate-700 hover:text-[#040989] hover:bg-slate-100/80 font-medium"
                                  }`}
                                >
                                  <Link
                                    href={item.href}
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="flex items-center gap-3 flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg"
                                  >
                                    <ItemIcon
                                      className={`w-4.5 h-4.5 flex-shrink-0 transition-colors duration-150 ${
                                        isActive ? "text-[#040989]" : "text-slate-500"
                                      }`}
                                    />
                                    <span className="text-xs uppercase font-normal tracking-wider truncate">
                                      {item.label}
                                    </span>
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      if (item.toggleExpand) item.toggleExpand();
                                    }}
                                    aria-expanded={item.isExpanded}
                                    aria-controls={submenuId}
                                    aria-label={`${item.label} alt menüsünü ${
                                      item.isExpanded ? "kapat" : "aç"
                                    }`}
                                    className="w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg transition-colors duration-150 hover:bg-slate-200 text-slate-400 hover:text-slate-700"
                                  >
                                    <ChevronDown
                                      className={`w-4 h-4 transition-transform duration-200 ease-out motion-reduce:transition-none ${
                                        item.isExpanded ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>
                                </div>

                                <AnimatePresence initial={false}>
                                  {item.isExpanded && (
                                    <motion.div
                                      id={submenuId}
                                      role="region"
                                      aria-label={`${item.label} Alt Menüsü`}
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: "auto" }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{
                                        duration: 0.2,
                                        ease: [0.16, 1, 0.3, 1],
                                      }}
                                      className="ml-5 pl-3 border-l-2 border-[#0E1E38]/30 space-y-0.5 py-1 overflow-hidden"
                                    >
                                      {item.subItems.map((sub, sIdx) => {
                                        const SubIcon = sub.icon;
                                        return (
                                          <Link
                                            key={sIdx}
                                            href={sub.href}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 ${
                                              sub.isSubActive
                                                ? "bg-slate-100 text-[#040989] font-normal"
                                                : "text-slate-600 hover:text-[#040989] hover:bg-slate-50 font-medium"
                                            }`}
                                          >
                                            <SubIcon
                                              className={`w-4 h-4 flex-shrink-0 transition-colors duration-150 ${
                                                sub.isSubActive
                                                  ? "text-[#040989]"
                                                  : "text-slate-400"
                                              }`}
                                            />
                                            <span>{sub.label}</span>
                                          </Link>
                                        );
                                      })}
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          }

                          return (
                            <Link
                              key={idx}
                              href={item.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-semibold rounded-xl transition-[background-color,color,box-shadow] duration-180 ease-out min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E1E38]/20 motion-reduce:transition-none ${
                                isActive
                                  ? "text-[#040989] bg-white shadow-sm font-normal"
                                  : "text-slate-700 hover:text-[#040989] hover:bg-slate-100/80 font-medium"
                              }`}
                            >
                              <ItemIcon
                                className={`w-4.5 h-4.5 flex-shrink-0 transition-colors duration-150 ${
                                  isActive ? "text-[#040989]" : "text-slate-500"
                                }`}
                              />
                              <span className="text-xs uppercase font-normal tracking-wider truncate">
                                {item.label}
                              </span>
                            </Link>
                          );
                        })}
                      </nav>

                      <div className="pt-3 border-t border-[#D6E4FF]/50 flex-shrink-0 space-y-2">
                        <ThemeToggle
                          showLabel
                          className="w-full justify-start px-3.5 py-2.5 min-h-[44px]"
                        />
                        <button
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            handleLogout();
                          }}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-sm font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors duration-150 w-full text-left min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 motion-reduce:transition-none"
                        >
                          <LogOut className="w-4.5 h-4.5 flex-shrink-0 transition-colors duration-150" />
                          <span className="text-xs uppercase tracking-wider">
                            Çıkış Yap
                          </span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isMobileSearchOpen && (
                <motion.div
                  ref={mobileSearchModalRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Hisse ve Varlık Arama"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="fixed inset-0 z-[90] md:hidden bg-[#F5F7FA] dark:bg-[#02041A] flex flex-col pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] overscroll-none"
                >
                  <div className="flex items-center justify-between px-4 h-14 border-b border-[#D6E4FF]/60 shrink-0">
                    <span className="text-sm clash-title font-medium text-[#040989] dark:text-[#F5F7FA]">
                      Hızlı Arama
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsMobileSearchOpen(false)}
                      aria-label="Aramayı kapat"
                      className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#040989] dark:text-[#F5F7FA] active:scale-95"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-4 flex-1 overflow-y-auto overscroll-contain touch-pan-y">
                    <GlobalSearch
                      autoFocus
                      placeholder="Hisse kodu, fon veya şirket ara..."
                      onSelect={() => setIsMobileSearchOpen(false)}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex-1 bg-transparent p-0 pb-20 md:pb-0 relative min-w-0">
              {children}
            </div>

            <nav
              aria-label="Alt Mobil Menü"
              className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-xl border-t border-[#D6E4FF]/80 shadow-[0_-6px_24px_rgba(4,9,137,0.08)] pb-[env(safe-area-inset-bottom,0px)]"
            >
              <div className="grid grid-cols-5 items-stretch h-16 px-1">
                <Link
                  href="/dashboard"
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors ${
                    pathname === "/dashboard"
                      ? "text-[#004BFA] dark:text-[#5B80FF]"
                      : "text-slate-500 dark:text-[#D6E4FF]/70"
                  }`}
                >
                  <Home className="w-5 h-5" />
                  <span className="text-[10px] leading-none clash-subtitle">Özet</span>
                </Link>

                <Link
                  href="/dashboard/portfolio"
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors ${
                    pathname.startsWith("/dashboard/portfolio") ||
                    pathname.startsWith("/dashboard/report") ||
                    pathname.startsWith("/ornek-portfoy")
                      ? "text-[#004BFA] dark:text-[#5B80FF]"
                      : "text-slate-500 dark:text-[#D6E4FF]/70"
                  }`}
                >
                  <PieChart className="w-5 h-5" />
                  <span className="text-[10px] leading-none clash-subtitle">Portföy</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsMobileSearchOpen(true)}
                  aria-label="Hisse Ara"
                  className="flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl text-[#004BFA] dark:text-[#5B80FF] active:scale-95 transition-transform"
                >
                  <span className="w-9 h-9 rounded-full bg-[#004BFA] text-white flex items-center justify-center shadow-md shadow-[#004BFA]/30 -mt-1">
                    <Search className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] leading-none clash-subtitle">Ara</span>
                </button>

                <Link
                  href="/varlik"
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors ${
                    pathname === "/varlik" ||
                    (pathname.startsWith("/varlik/") && !pathname.startsWith("/varlik/sektor")) ||
                    pathname === "/dashboard/data" ||
                    pathname.startsWith("/dashboard/varlik")
                      ? "text-[#004BFA] dark:text-[#5B80FF]"
                      : "text-slate-500 dark:text-[#D6E4FF]/70"
                  }`}
                >
                  <LayoutGrid className="w-5 h-5" />
                  <span className="text-[10px] leading-none clash-subtitle">Hisseler</span>
                </Link>

                <button
                  ref={hamburgerRef}
                  type="button"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label="Menüyü aç"
                  aria-expanded={isMobileMenuOpen}
                  aria-controls="mobile-nav-drawer"
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors ${
                    isMobileMenuOpen
                      ? "text-[#004BFA] dark:text-[#5B80FF]"
                      : "text-slate-500 dark:text-[#D6E4FF]/70"
                  }`}
                >
                  <Menu className="w-5 h-5" />
                  <span className="text-[10px] leading-none clash-subtitle">Menü</span>
                </button>
              </div>
            </nav>
          </main>
        </div>
      </div>
    </div>
  );
}
