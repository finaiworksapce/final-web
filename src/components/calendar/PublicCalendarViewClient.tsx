"use client";

import React, { useMemo, useState } from "react";
import { EarningsCalendarView } from "@/components/calendar/views/EarningsCalendarView";
import { IpoCalendarView } from "@/components/calendar/views/IpoCalendarView";
import { DividendCalendarView } from "@/components/calendar/views/DividendCalendarView";
import { EconomicCalendarView } from "@/components/calendar/views/EconomicCalendarView";
import type { ActiveFilterChip } from "@/components/calendar/views/CalendarFilterPrimitives";
import {
  CustomDateRange,
  PageSizeOption,
  compareIposByTalepToplama,
  getEconomicEventTimestamp,
  getEconomicImpactLevel,
  getItemAmount,
  getItemTimestamp,
  getItemYield,
  isDividendDateAnnounced,
  isEconomicEventReleased,
  isIpoDateAnnounced,
  isTimestampInCustomRange,
} from "@/components/calendar/views/calendar-utils";

export type PublicCalendarType = "earnings" | "ipo" | "dividends" | "economic";

interface PublicCalendarViewClientProps {
  type: PublicCalendarType;
  initialItems: any[];
  bannerTitle?: string;
  hideBanner?: boolean;
}

function matchesPresetDate(ts: number, preset: string, customRange: CustomDateRange | null): boolean {
  if (preset === "all") return true;
  if (preset === "custom") return isTimestampInCustomRange(ts, customRange);
  if (!ts) return false;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  if (preset === "today") return ts >= todayStart && ts < todayStart + dayMs;
  if (preset === "this_week" || preset === "week") return ts >= todayStart && ts < todayStart + 7 * dayMs;
  if (preset === "this_month" || preset === "month") return ts >= todayStart && ts < todayStart + 31 * dayMs;
  if (preset === "upcoming") return ts >= todayStart;
  if (preset === "past") return ts < todayStart;
  return true;
}

export default function PublicCalendarViewClient({
  type,
  initialItems,
  bannerTitle,
  hideBanner = false,
}: PublicCalendarViewClientProps) {
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [customDateRange, setCustomDateRange] = useState<CustomDateRange | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");
  const [yieldFilter, setYieldFilter] = useState("all");
  const [amountFilter, setAmountFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [importanceFilter, setImportanceFilter] = useState("all");
  const [sort, setSort] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PageSizeOption>(20);

  const handleClearAll = () => {
    setSearch("");
    setDateFilter("all");
    setCustomDateRange(null);
    setStatusFilter("all");
    setPeriodFilter("all");
    setPriceFilter("all");
    setYieldFilter("all");
    setAmountFilter("all");
    setCountryFilter("all");
    setImportanceFilter("all");
    setSort("default");
    setCurrentPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const list = (initialItems || []).filter((item) => {
      if (q) {
        const hay = `${item.symbol || ""} ${item.companyName || ""} ${item.event || ""} ${item.country || ""}`.toLocaleLowerCase("tr-TR");
        if (!hay.includes(q)) return false;
      }

      if (type === "earnings") {
        const ts = getItemTimestamp(item, "earnings");
        if (!matchesPresetDate(ts, dateFilter, customDateRange)) return false;
        if (periodFilter !== "all" && String(item.period || "") !== periodFilter) return false;
        if (statusFilter === "completed" && (!ts || ts > todayStart)) return false;
        if (statusFilter === "upcoming" && (!ts || ts <= todayStart)) return false;
        return true;
      }

      if (type === "ipo") {
        const ts = getItemTimestamp(item, "ipo");
        if (!matchesPresetDate(ts, dateFilter, customDateRange)) return false;
        if (statusFilter === "announced" && !isIpoDateAnnounced(item)) return false;
        if (statusFilter === "draft" && isIpoDateAnnounced(item)) return false;
        return true;
      }

      if (type === "dividends") {
        const ts = getItemTimestamp(item, "dividends");
        if (!matchesPresetDate(ts, dateFilter, customDateRange)) return false;
        if (statusFilter === "upcoming" && (!isDividendDateAnnounced(item) || ts < todayStart)) return false;
        if (statusFilter === "completed" && (!ts || ts >= todayStart)) return false;
        if (yieldFilter === "high" && getItemYield(item) < 5) return false;
        if (yieldFilter === "medium" && (getItemYield(item) < 2 || getItemYield(item) >= 5)) return false;
        if (amountFilter === "high" && getItemAmount(item) < 5) return false;
        return true;
      }

      if (type === "economic") {
        const ts = getEconomicEventTimestamp(item);
        if (!matchesPresetDate(ts, dateFilter, customDateRange)) return false;
        if (countryFilter !== "all") {
          const c = `${item.country || ""} ${item.currency || ""}`.toLowerCase();
          if (countryFilter === "tr" && !c.includes("türk") && !c.includes("turk") && !c.includes("try")) return false;
          if (countryFilter === "us" && !c.includes("abd") && !c.includes("usd") && !c.includes("united states")) return false;
          if (countryFilter === "eu" && !c.includes("avrupa") && !c.includes("eur") && !c.includes("euro")) return false;
          if (countryFilter === "uk" && !c.includes("ingil") && !c.includes("gbp") && !c.includes("united kingdom")) return false;
        }
        if (importanceFilter !== "all") {
          const lvl = getEconomicImpactLevel(item.impact);
          if (importanceFilter === "high" && lvl < 3) return false;
          if (importanceFilter === "medium" && lvl < 2) return false;
        }
        if (statusFilter === "released" && !isEconomicEventReleased(item)) return false;
        if (statusFilter === "upcoming" && isEconomicEventReleased(item)) return false;
        return true;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (type === "ipo" && sort === "default") {
        return compareIposByTalepToplama(a, b);
      }
      if (type === "dividends") {
        if (sort === "yield_desc") return getItemYield(b) - getItemYield(a);
        if (sort === "amount_desc") return getItemAmount(b) - getItemAmount(a);
        return getItemTimestamp(b, "dividends") - getItemTimestamp(a, "dividends");
      }
      if (type === "economic") {
        if (sort === "impact_desc") return getEconomicImpactLevel(b.impact) - getEconomicImpactLevel(a.impact);
        return getEconomicEventTimestamp(a) - getEconomicEventTimestamp(b);
      }
      if (sort === "date_asc") return getItemTimestamp(a, type) - getItemTimestamp(b, type);
      return getItemTimestamp(b, type) - getItemTimestamp(a, type);
    });
  }, [
    initialItems,
    type,
    search,
    dateFilter,
    customDateRange,
    statusFilter,
    periodFilter,
    yieldFilter,
    amountFilter,
    countryFilter,
    importanceFilter,
    sort,
  ]);

  const activeChips: ActiveFilterChip[] = [];
  if (search) activeChips.push({ id: "search", label: `Arama: ${search}`, clear: () => setSearch("") });
  if (dateFilter !== "all") activeChips.push({ id: "date", label: `Tarih: ${dateFilter}`, clear: () => { setDateFilter("all"); setCustomDateRange(null); } });
  if (statusFilter !== "all") activeChips.push({ id: "status", label: `Durum: ${statusFilter}`, clear: () => setStatusFilter("all") });
  if (countryFilter !== "all") activeChips.push({ id: "country", label: `Ülke: ${countryFilter.toUpperCase()}`, clear: () => setCountryFilter("all") });

  const perPageNum = itemsPerPage;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPageNum));
  const safePage = Math.min(currentPage, totalPages);
  const pageItems = filtered.slice((safePage - 1) * perPageNum, safePage * perPageNum);

  const handleDateChange = (preset: string, custom?: CustomDateRange | null) => {
    setDateFilter(preset);
    setCustomDateRange(custom ?? null);
    setCurrentPage(1);
  };

  if (type === "earnings") {
    return (
      <EarningsCalendarView
        items={pageItems}
        totalCount={filtered.length}
        loading={false}
        search={search}
        dateFilter={dateFilter}
        customDateRange={customDateRange}
        periodFilter={periodFilter}
        statusFilter={statusFilter}
        portfolioOnly={false}
        sort={sort}
        activeChips={activeChips}
        currentPage={safePage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        onBack={() => {}}
        onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
        onDateChange={handleDateChange}
        onPeriodChange={(v) => { setPeriodFilter(v); setCurrentPage(1); }}
        onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
        onPortfolioToggle={() => {}}
        onSortChange={(v) => { setSort(v); setCurrentPage(1); }}
        onClearAll={handleClearAll}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
        isPublic
        bannerTitle={bannerTitle}
        hideBanner={hideBanner}
      />
    );
  }

  if (type === "ipo") {
    return (
      <IpoCalendarView
        items={pageItems}
        totalCount={filtered.length}
        loading={false}
        search={search}
        dateFilter={dateFilter}
        customDateRange={customDateRange}
        statusFilter={statusFilter}
        priceFilter={priceFilter}
        sort={sort}
        activeChips={activeChips}
        currentPage={safePage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        onBack={() => {}}
        onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
        onDateChange={handleDateChange}
        onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
        onPriceChange={(v) => { setPriceFilter(v); setCurrentPage(1); }}
        onSortChange={(v) => { setSort(v); setCurrentPage(1); }}
        onClearAll={handleClearAll}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
        isPublic
        bannerTitle={bannerTitle}
      />
    );
  }

  if (type === "dividends") {
    return (
      <DividendCalendarView
        items={pageItems}
        totalCount={filtered.length}
        loading={false}
        search={search}
        dateFilter={dateFilter}
        customDateRange={customDateRange}
        statusFilter={statusFilter}
        yieldFilter={yieldFilter}
        amountFilter={amountFilter}
        portfolioOnly={false}
        sort={sort}
        activeChips={activeChips}
        currentPage={safePage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        onBack={() => {}}
        onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
        onDateChange={handleDateChange}
        onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
        onYieldChange={(v) => { setYieldFilter(v); setCurrentPage(1); }}
        onAmountChange={(v) => { setAmountFilter(v); setCurrentPage(1); }}
        onPortfolioToggle={() => {}}
        onSortChange={(v) => { setSort(v); setCurrentPage(1); }}
        onClearAll={handleClearAll}
        onPageChange={setCurrentPage}
        onItemsPerPageChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
        isPublic
        bannerTitle={bannerTitle}
      />
    );
  }

  return (
    <EconomicCalendarView
      items={pageItems}
      totalCount={filtered.length}
      loading={false}
      search={search}
      dateFilter={dateFilter}
      customDateRange={customDateRange}
      countryFilter={countryFilter}
      importanceFilter={importanceFilter}
      statusFilter={statusFilter}
      sort={sort}
      activeChips={activeChips}
      currentPage={safePage}
      totalPages={totalPages}
      itemsPerPage={itemsPerPage}
      onBack={() => {}}
      onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
      onDateChange={handleDateChange}
      onCountryChange={(v) => { setCountryFilter(v); setCurrentPage(1); }}
      onImportanceChange={(v) => { setImportanceFilter(v); setCurrentPage(1); }}
      onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
      onSortChange={(v) => { setSort(v); setCurrentPage(1); }}
      onClearAll={handleClearAll}
      onPageChange={setCurrentPage}
      onItemsPerPageChange={(s) => { setItemsPerPage(s); setCurrentPage(1); }}
      isPublic
      bannerTitle={bannerTitle}
    />
  );
}
