"use client";

import { Suspense } from "react";
import { DashboardChrome } from "@/components/layout/DashboardChrome";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <DashboardChrome requireAuth={true}>{children}</DashboardChrome>
    </Suspense>
  );
}
