// Force all dashboard routes to be dynamic (no prerendering).
// Dashboard pages use localStorage (getUser/getToken) which is unavailable at build time.
export const dynamic = "force-dynamic";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
