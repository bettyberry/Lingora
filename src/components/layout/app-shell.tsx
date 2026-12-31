"use client";

import {
  BookOpen,
  Flame,
  Home,
  LineChart,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import {
  UserAvatarBadge,
  UserAvatarProvider,
} from "@/components/providers/user-avatar-provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface AppShellProps {
  preferredName?: string | null;
  accountEmail?: string | null;
  aiProviderLabel: string;
  isAdmin?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/practice", label: "Practice", icon: MessageCircle },
  { href: "/vocabulary", label: "Vocabulary", icon: BookOpen },
  { href: "/history", label: "Progress", icon: LineChart },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  preferredName,
  accountEmail,
  aiProviderLabel,
  isAdmin = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = isAdmin
    ? [...NAV_ITEMS, { href: "/admin", label: "Admin", icon: ShieldCheck }]
    : NAV_ITEMS;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
      router.replace("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const initials = (preferredName?.trim()?.[0] ?? "L").toUpperCase();

  if (pathname.startsWith("/admin")) {
    return (
      <UserAvatarProvider accountEmail={accountEmail} preferredName={preferredName}>
        {children}
      </UserAvatarProvider>
    );
  }

  return (
    <UserAvatarProvider accountEmail={accountEmail} preferredName={preferredName}>
      <div className="min-h-screen bg-[#F6F4FF] text-[#1E1740]">
      {/* Deep Royal Violet Left Sidebar (fixed so it stays stationary while scrolling) */}
      <aside className="hidden bg-gradient-to-b from-[#4527A0] via-[#3B2190] to-[#2D1773] px-4 py-5 text-white md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-60 md:flex-col md:justify-between md:overflow-x-hidden md:overflow-y-auto">
        <div className="space-y-6">
          <div className="px-2">
            <BrandMark href="/dashboard" tone="light" />
          </div>

          <nav aria-label="Primary workspace navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 text-sm font-semibold transition-all ${
                    active
                      ? "-mr-4 rounded-l-2xl bg-[#F6F4FF] text-[#3B2190] shadow-xs"
                      : "rounded-2xl text-[#DFD8FC] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4">
          <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-3 text-center backdrop-blur-xs">
            <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#FFB020]/20 text-[#FFB020]">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-2 inline-block rounded-full bg-[#FFB020] px-3 py-0.5 text-[11px] font-bold text-[#1E1740]">
              Keep going!
            </p>
            <p className="mt-1.5 text-[10px] text-[#DFD8FC]">{aiProviderLabel}</p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#DFD8FC] transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-x-clip pb-24 md:pb-0 md:pl-60">
        {/* Mobile Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E8E2FA] bg-[#F6F4FF]/95 px-4 py-3 backdrop-blur-xs md:hidden">
          <BrandMark href="/dashboard" size="sm" />
          <div className="flex items-center gap-2.5">
            <Link href="/settings" aria-label="Open profile and settings">
              <UserAvatarBadge
                sizeClass="h-8 w-8"
                textClass="text-xs"
                pxSize={32}
                fallbackText={initials}
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCD4F4] bg-white text-[#432C9E] cursor-pointer"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileOpen ? (
          <nav
            aria-label="Mobile drawer"
            className="border-b border-[#E8E2FA] bg-white px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold ${
                      active
                        ? "bg-[#EFEBF9] text-[#432C9E]"
                        : "text-[#432C9E] hover:bg-[#F6F4FF]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-1 flex items-center gap-2.5 rounded-xl border-t border-[#F1ECFA] px-3 py-2.5 text-left text-sm font-semibold text-[#432C9E] hover:bg-[#F6F4FF] cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </nav>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E8E2FA] bg-white/95 px-1.5 py-1.5 backdrop-blur-xs md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-semibold sm:text-[11px] ${
                active ? "bg-[#EFEBF9] text-[#6B4CE6]" : "text-[#5C567A]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      </div>
    </UserAvatarProvider>
  );
}
