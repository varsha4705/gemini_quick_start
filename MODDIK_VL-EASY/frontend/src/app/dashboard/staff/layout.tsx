"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import StaffSidebar from "@/components/staff/StaffSidebar";
import { getUser, clearSession } from "@/lib/auth";
import { apiFetch } from "@/lib/api";

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "staff") {
      router.replace("/login");
    }
  }, [router]);

  const handleLogout = async () => {
    try { await apiFetch("/api/auth/logout", { method: "POST" }); } catch {}
    clearSession();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <StaffSidebar />
      <div className="ml-[260px] transition-all duration-300">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 border border-teal-200">
              STAFF
            </span>
            <span className="text-xs text-gray-400">Moddik Educator Hub</span>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
          >
            Sign out
          </button>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
