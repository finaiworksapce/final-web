"use client"

import React, { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { LucideIcon } from "lucide-react"

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

interface NavItem {
  name: string
  shortName?: string
  url: string
  icon: LucideIcon
  mobileOnly?: boolean
}

interface NavBarProps {
  items: NavItem[]
  className?: string
}

export function TubelightNavbar({ items, className }: NavBarProps) {
  const [activeTab, setActiveTab] = useState(items[0].name)

  return (
    <div
      className={cn(
        "fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:top-5 sm:bottom-auto left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-20px)]",
        className,
      )}
    >
      <div className="flex items-center gap-0.5 sm:gap-2 lg:gap-3 border border-[#78B8F5]/30 bg-white/90 dark:bg-[#02041A]/90 dark:border-white/10 backdrop-blur-xl py-1.5 px-2 sm:px-3 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)]">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.name

          return (
            <Link
              key={item.name}
              href={item.url}
              aria-label={item.name}
              onClick={() => setActiveTab(item.name)}
              className={cn(
                "relative cursor-pointer text-xs lg:text-sm clash-subtitle font-[325] tracking-tight px-2.5 sm:px-3.5 lg:px-5 py-1.5 lg:py-2 rounded-full transition-colors duration-300 border-b-0",
                "text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white",
                isActive && "text-[#004BFA] dark:text-[#78B8F5] font-medium",
                item.mobileOnly && "md:hidden",
              )}
              style={{ borderBottom: 'none' }}
            >
              <span className="hidden md:inline whitespace-nowrap">{item.name}</span>
              <span className="md:hidden flex flex-col items-center gap-0.5">
                <Icon size={17} strokeWidth={2.2} />
                <span className="text-[11px] leading-none whitespace-nowrap">{item.shortName || item.name}</span>
              </span>
              
              {isActive && (
                <motion.div
                  layoutId="lamp"
                  className="absolute inset-0 w-full bg-[#78B8F5]/20 dark:bg-[#004BFA]/30 rounded-full -z-10 border border-[#78B8F5]/40 dark:border-blue-400/40"
                  initial={false}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                />
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
