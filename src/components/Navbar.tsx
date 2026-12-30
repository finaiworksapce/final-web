"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@/components/providers/UserProvider";
import { usePathname } from "next/navigation";

// Import new Tubelight Navbar and Icons
import { TubelightNavbar } from "@/components/ui/tubelight-navbar";
import { Home, Compass, Info, ShieldCheck, Users } from "lucide-react";
import { Menu as LucideMenu, X } from "lucide-react";
import { FinAiLogo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const { isAuthenticated } = useUser();
    const pathname = usePathname();
    const isAuthPage = pathname === "/login" || pathname === "/register";

    // Scroll efekti için
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const navItems = [
        { name: 'Ana Sayfa', url: '/#hero', icon: Home },
        { name: 'Özellikler', url: '/#features', icon: Compass },
        { name: 'Hakkımızda', url: '/about', icon: Users },
        { name: 'Merak Ettikleriniz', url: '/#faq', icon: Info },
    ];

    // SADECE Laptop/Desktop üst menüsü için ("Hakkımızda" çıkarılmış, mobil menüde korunuyor)
    const desktopNavItems = [
        { name: 'Ana Sayfa', shortName: 'Ana Sayfa', url: '/#hero', icon: Home },
        { name: 'Özellikler', shortName: 'Özellikler', url: '/#features', icon: Compass },
        { name: 'Hakkımızda', shortName: 'Hakkımızda', url: '/about', icon: Users, mobileOnly: true },
        { name: 'Merak Ettikleriniz', shortName: 'SSS', url: '/#faq', icon: Info },
    ];

    if (isAuthPage) return null;

    return (
        <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] sm:py-4 bg-white/80 dark:bg-[#02041A]/85 backdrop-blur-md' : 'pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] sm:py-6'}`}>
            <div className="w-full px-4 sm:px-8 lg:px-12 relative flex items-center justify-between">
                
                {/* Sol Taraf - Logo */}
                <Link href="/" className="flex items-center group relative z-50 transition-transform hover:scale-105 shrink-0">
                    <FinAiLogo className="h-9 sm:h-10 md:h-12 w-auto" />
                </Link>

                {/* Orta Taraf - Tubelight Menu (Desktopta Üstte, Mobilde Altta Alt Bar) */}
                <TubelightNavbar items={desktopNavItems} />

                {/* Sağ Taraf - Butonlar */}
                <div className="flex items-center gap-1.5 sm:gap-2.5 relative z-50 shrink-0">
                    <ThemeToggle />
                    {isAuthenticated ? (
                        <Link href="/dashboard" passHref legacyBehavior>
                            <motion.a
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="cursor-pointer px-3 sm:px-5 py-2.5 sm:py-2 text-xs sm:text-sm clash-subtitle text-white bg-[#0E1E38] hover:bg-[#102240] rounded-full shadow-sm transition-all block whitespace-nowrap"
                            >
                                Panele Git
                            </motion.a>
                        </Link>
                    ) : (
                        <div className="flex items-center gap-1.5 sm:gap-2">
                            <Link href="/login" passHref legacyBehavior>
                                <motion.a
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="cursor-pointer px-3 sm:px-4 py-2.5 sm:py-1.5 text-xs sm:text-sm clash-subtitle text-[#0E1E38] dark:text-white hover:bg-[#78B8F5]/15 dark:hover:bg-slate-800 rounded-full border border-[#78B8F5] dark:border-slate-600 transition-all bg-white dark:bg-slate-900/90 relative z-50 block whitespace-nowrap shadow-xs"
                                >
                                    Giriş Yap
                                </motion.a>
                            </Link>
                            <Link href="/login?tab=register" passHref legacyBehavior>
                                <motion.a
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="cursor-pointer px-3 sm:px-4 py-2.5 sm:py-1.5 text-xs sm:text-sm clash-subtitle text-white bg-[#0E1E38] hover:bg-[#102240] dark:bg-[#004BFA] dark:hover:bg-[#1D4ED8] dark:border dark:border-blue-400/30 rounded-full shadow-sm transition-all relative z-50 block whitespace-nowrap"
                                >
                                    Kaydol
                                </motion.a>
                            </Link>
                        </div>
                    )}

                    {/* Mobile Hamburger Button */}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="p-2.5 bg-white/80 backdrop-blur-md rounded-xl border border-slate-200/50 shadow-sm text-[#0E1E38] hidden"
                    >
                        {isOpen ? <X className="w-6 h-6" /> : <LucideMenu className="w-6 h-6" />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu Content (Hamburger açıldığında) */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="sm:hidden absolute top-[80px] left-4 right-4 bg-white/95 backdrop-blur-2xl border border-[#78B8F5]/40 rounded-3xl shadow-2xl overflow-hidden z-[60]"
                    >
                        <div className="px-5 py-6 space-y-3">
                            {navItems.map((item) => (
                                <Link 
                                    key={item.name} 
                                    href={item.url} 
                                    onClick={() => setIsOpen(false)} 
                                    className="flex items-center gap-4 px-4 py-3.5 text-base font-bold text-[#0E1E38] hover:bg-slate-50 border border-transparent hover:border-slate-100 rounded-2xl transition-all border-b-0"
                                    style={{ borderBottom: 'none' }}
                                >
                                    <item.icon className="w-5 h-5 text-blue-600" />
                                    {item.name}
                                </Link>
                            ))}
                            <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col gap-3 px-2">
                                {!isAuthenticated && (
                                    <Link
                                        href="/login?tab=register"
                                        onClick={() => setIsOpen(false)}
                                        className="block w-full text-center px-4 py-3.5 text-base font-bold text-white bg-[#0E1E38] hover:bg-black rounded-2xl shadow-lg shadow-[#0E1E38]/20 transition-all"
                                    >
                                        Kaydol
                                    </Link>
                                )}
                                <Link
                                    href={isAuthenticated ? "/dashboard" : "/login"}
                                    onClick={() => setIsOpen(false)}
                                    className="block w-full text-center px-4 py-3.5 text-base font-bold text-[#0E1E38] bg-slate-50 hover:bg-slate-100 border-2 border-slate-200 rounded-2xl transition-all"
                                >
                                    {isAuthenticated ? "Panele Git" : "Giriş Yap"}
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
