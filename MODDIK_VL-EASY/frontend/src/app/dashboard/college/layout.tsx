"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { getUser } from "@/lib/auth";
import { SidebarProvider, useSidebar } from "@/context/SidebarContext";

/** Inner layout — can use context hooks here */
function CollegeLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { collapsed } = useSidebar();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "student") {
      if (user.role === "admin") router.replace("/dashboard/admin");
      else if (user.role === "staff") router.replace("/dashboard/staff");
    }
  }, [router]);

  return (
    <div className="flex flex-col min-h-screen bg-background grid-bg">
      {/* Topbar — full width, contains hamburger on mobile */}
      <Topbar />

      {/* Body: sidebar + content */}
      <div className="flex flex-1 min-h-0">
        <Sidebar />

        {/* Content shifts right to make room for sidebar:
            mobile  (< md)  : no margin (sidebar is a drawer overlay)
            tablet  (md–lg) : 72px  (icon-only sidebar)
            desktop (lg+)   : 72px collapsed | 256px expanded */}
        <main
          className={[
            "flex-1 min-w-0 overflow-y-auto transition-all duration-200",
            // Mobile: no margin
            "ml-0",
            // Tablet: always 72px (icon sidebar is always visible)
            "md:ml-[72px]",
            // Desktop: depends on collapsed state
            collapsed ? "lg:ml-[72px]" : "lg:ml-[256px]",
          ].join(" ")}
        >
          <div className="p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Outer layout wraps with provider */
export default function CollegeLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <CollegeLayoutInner>{children}</CollegeLayoutInner>
    </SidebarProvider>
  );
}
