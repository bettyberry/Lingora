"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  MonitorPlay,
  Play,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  KpiSparkline,
  PlatformGrowthChart,
  SkillsDonutChart,
} from "@/components/admin/admin-charts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DEFAULT_SCENARIOS,
  formatLevelLabel,
  PROFICIENCY_LEVELS,
} from "@/lib/constants/catalog";
import type {
  AdminActivityItem,
  AdminDashboardData,
  AdminGrowthRange,
  AdminUserSummary,
} from "@/lib/data/admin-queries";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type { ProficiencyLevel } from "@/types/domain";

interface AdminDashboardProps {
  initialData: AdminDashboardData;
  currentAdminId: string;
  adminName?: string;
  adminEmail?: string;
  aiProviderLabel?: string;
  adminEmailsCount?: number;
}

type AdminTab =
  | "dashboard"
  | "users"
  | "interviews"
  | "analytics"
  | "content"
  | "settings"
  | "billing";

type StatusFilter = "all" | "active" | "suspended" | "admins";
type SortOption = "recent" | "most_active" | "name";

const RANGE_OPTIONS: ReadonlyArray<{
  value: AdminGrowthRange;
  label: string;
}> = [
  { value: "7D", label: "Last 7 days" },
  { value: "30D", label: "Last 30 days" },
  { value: "90D", label: "Last 90 days" },
  { value: "1Y", label: "Last 1 year" },
];

const NAV_ITEMS: ReadonlyArray<{
  id: AdminTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "users", label: "Users", icon: Users },
  { id: "interviews", label: "Interviews", icon: MonitorPlay },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "content", label: "Content", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "billing", label: "Billing", icon: CreditCard },
];

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "A"
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return "just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  const diffDays = Math.round(diffHr / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

function renderActivityIcon(type: AdminActivityItem["type"]) {
  if (type === "session") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFE9FF] text-[#6036DE]">
        <Video className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === "user") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8ECFF] text-[#6672E5]">
        <UserPlus className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === "interview") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6E2FC] text-[#4B27C6]">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E4F4F1] text-[#2F8579]">
      <Settings className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function AdminDashboard({
  initialData,
  currentAdminId,
  adminName = "Admin",
  adminEmail = "",
  aiProviderLabel = "Gemini AI",
  adminEmailsCount = 0,
}: AdminDashboardProps) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserSummary[]>(initialData.users);
  const [stats, setStats] = useState(initialData.stats);
  const [previewMode] = useState(initialData.previewMode);

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [growthRange, setGrowthRange] = useState<AdminGrowthRange>("30D");
  const [analyticsMetric, setAnalyticsMetric] = useState<
    "users" | "sessions" | "messages"
  >("users");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [contentCategory, setContentCategory] = useState<string>("all");

  const [selectedUser, setSelectedUser] = useState<AdminUserSummary | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] =
    useState<AdminUserSummary | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [sidebarMenuOpen, setSidebarMenuOpen] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const adminFirstName =
    adminName.trim().split(/\s+/)[0] || "Admin";
  const adminInitial = adminFirstName[0]?.toUpperCase() || "A";

  const computedStats = useMemo(() => {
    const totalSessions = users.reduce((s, u) => s + u.sessionsCount, 0);
    const completedSessions = users.reduce(
      (s, u) => s + u.completedSessionsCount,
      0
    );
    const totalPracticeMinutes = users.reduce(
      (s, u) => s + u.practiceMinutes,
      0
    );

    return {
      ...stats,
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.status === "active").length,
      suspendedUsers: users.filter((u) => u.status === "suspended").length,
      adminCount: users.filter((u) => u.role === "admin").length,
      totalSessions,
      totalMessages: users.reduce((s, u) => s + u.messagesCount, 0),
      totalPracticeMinutes,
      totalVocabularySaved: users.reduce(
        (s, u) => s + u.vocabularySavedCount,
        0
      ),
      completionRate:
        totalSessions > 0
          ? Math.round((completedSessions / totalSessions) * 100)
          : stats.completionRate,
      avgSessionMinutes:
        totalSessions > 0
          ? Number((totalPracticeMinutes / totalSessions).toFixed(1))
          : stats.avgSessionMinutes,
    };
  }, [stats, users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = users.filter((user) => {
      if (statusFilter === "active" && user.status !== "active") return false;
      if (statusFilter === "suspended" && user.status !== "suspended") {
        return false;
      }
      if (statusFilter === "admins" && user.role !== "admin") return false;
      if (!q) return true;
      return (
        user.preferredName.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.id.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") {
        return a.preferredName.localeCompare(b.preferredName);
      }
      if (sortBy === "most_active") {
        return b.messagesCount - a.messagesCount;
      }
      const aTime = new Date(a.lastActiveAt ?? a.createdAt).getTime();
      const bTime = new Date(b.lastActiveAt ?? b.createdAt).getTime();
      return bTime - aTime;
    });
  }, [searchQuery, sortBy, statusFilter, users]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return stats.recentSessions;
    return stats.recentSessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.userName.toLowerCase().includes(q) ||
        s.userEmail.toLowerCase().includes(q)
    );
  }, [searchQuery, stats.recentSessions]);

  const levelDistribution = useMemo(() => {
    const counts = new Map<ProficiencyLevel, number>();
    for (const lvl of PROFICIENCY_LEVELS) {
      counts.set(lvl.value, 0);
    }
    for (const u of users) {
      counts.set(u.proficiencyLevel, (counts.get(u.proficiencyLevel) ?? 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return PROFICIENCY_LEVELS.map((lvl) => {
      const count = counts.get(lvl.value) ?? 0;
      return {
        ...lvl,
        count,
        widthPct: Math.round((count / max) * 100),
      };
    });
  }, [users]);

  const scenarioCategories = useMemo(() => {
    const cats = new Set<string>(["all"]);
    for (const sc of DEFAULT_SCENARIOS) {
      cats.add(sc.category);
    }
    return [...cats];
  }, []);

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEFAULT_SCENARIOS.filter((sc) => {
      if (contentCategory !== "all" && sc.category !== contentCategory) {
        return false;
      }
      if (!q) return true;
      return (
        sc.title.toLowerCase().includes(q) ||
        sc.description.toLowerCase().includes(q) ||
        sc.category.toLowerCase().includes(q)
      );
    });
  }, [contentCategory, searchQuery]);

  const visibleActivity = showAllActivity
    ? stats.recentActivity
    : stats.recentActivity.slice(0, 4);

  const maxDailyMessages = Math.max(
    10,
    ...stats.dailyActivity.map((d) => d.messages)
  );

  async function refreshDashboard() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/users");
      const data = (await response.json()) as AdminDashboardData & {
        error?: string;
      };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Unable to refresh admin data.",
        });
        return;
      }
      setUsers(data.users);
      setStats(data.stats);
      setFeedback({ type: "success", text: "Dashboard metrics refreshed." });
    } catch {
      setFeedback({ type: "error", text: "Network error refreshing data." });
    } finally {
      setRefreshing(false);
    }
  }

  async function runUserAction(
    user: AdminUserSummary,
    payload:
      | { action: "suspend" }
      | { action: "unsuspend" }
      | { action: "set_role"; role: "admin" | "learner" }
      | { action: "update_level"; proficiencyLevel: ProficiencyLevel }
      | { action: "clear_history" }
  ) {
    setBusyUserId(user.id);
    setFeedback(null);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Could not complete action.",
        });
        return;
      }

      const patchUser = (item: AdminUserSummary): AdminUserSummary => {
        if (item.id !== user.id) return item;
        if (payload.action === "suspend") {
          return { ...item, status: "suspended" };
        }
        if (payload.action === "unsuspend") {
          return { ...item, status: "active" };
        }
        if (payload.action === "set_role") {
          return { ...item, role: payload.role };
        }
        if (payload.action === "update_level") {
          return { ...item, proficiencyLevel: payload.proficiencyLevel };
        }
        return {
          ...item,
          sessionsCount: 0,
          completedSessionsCount: 0,
          messagesCount: 0,
          practiceMinutes: 0,
          recentConversations: [],
        };
      };

      setUsers((prev) => prev.map(patchUser));
      setSelectedUser((prev) => (prev ? patchUser(prev) : null));

      const msgs: Record<string, string> = {
        suspend: `${user.preferredName} has been suspended.`,
        unsuspend: `${user.preferredName} has been restored to active.`,
        set_role: `${user.preferredName}'s role was updated.`,
        update_level: `${user.preferredName}'s level was updated.`,
        clear_history: `Cleared conversation history for ${user.preferredName}.`,
      };
      setFeedback({ type: "success", text: msgs[payload.action]! });
    } catch {
      setFeedback({ type: "error", text: "Network error updating user." });
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDeleteUser(user: AdminUserSummary) {
    setBusyUserId(user.id);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setFeedback({
          type: "error",
          text: data.error ?? "Could not delete user.",
        });
        return;
      }
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
      if (selectedUser?.id === user.id) {
        setSelectedUser(null);
      }
      setConfirmDeleteUser(null);
      setFeedback({
        type: "success",
        text: `Deleted account for ${user.preferredName}.`,
      });
    } catch {
      setFeedback({ type: "error", text: "Network error deleting user." });
    } finally {
      setBusyUserId(null);
    }
  }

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

  function selectTab(tab: AdminTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  function renderSidebarContent() {
    return (
      <div className="flex h-full flex-col justify-between gap-4 px-4 py-4">
        <div className="space-y-5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => selectTab("dashboard")}
            className="flex cursor-pointer items-center gap-2.5 px-2 text-left"
            aria-label="Lingora admin home"
          >
            <span className="relative h-9 w-9 shrink-0">
              <Image
                src="/images/lingora-owl-logo.svg"
                alt=""
                fill
                unoptimized
                sizes="36px"
                className="object-contain"
              />
            </span>
            <span className="text-[21px] font-extrabold tracking-tight text-white">
              Lingora
            </span>
          </button>

          {/* Navigation */}
          <nav aria-label="Admin navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-gradient-to-r from-[#6035DD] to-[#4F27C8] text-white shadow-[0_8px_20px_rgba(91,50,214,0.45)]"
                      : "text-[#C6BAE9] hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === "users" && users.length > 0 ? (
                    <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                      {users.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Promo + Admin Chip */}
        <div className="space-y-3">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-[#3A217B]/90 to-[#29155F]/95 p-3.5 text-center shadow-[0_12px_30px_rgba(12,4,34,0.35)]">
            <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#FFB84D]/20 text-[#FFD06B] shadow-[0_0_24px_rgba(255,184,77,0.45)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="mt-2 text-sm font-bold text-white">
              Upgrade to Pro
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#CFC4F0]">
              Unlock advanced analytics and features.
            </p>
            <button
              type="button"
              onClick={() => selectTab("billing")}
              className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#231054] transition-transform hover:scale-[1.02]"
            >
              Upgrade Now
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setSidebarMenuOpen((open) => !open)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/10"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#221052]">
                {adminInitial}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                {adminFirstName}
              </span>
              <ChevronDown
                className="h-4 w-4 text-[#C6BAE9]"
                aria-hidden="true"
              />
            </button>

            {sidebarMenuOpen ? (
              <div className="absolute bottom-12 left-0 right-0 z-40 rounded-2xl border border-[#E6E0F8] bg-white p-1.5 text-[#1E1740] shadow-[0_18px_40px_rgba(20,6,51,0.3)]">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#F6F4FF]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
                  Learner app
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarMenuOpen(false);
                    selectTab("settings");
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold hover:bg-[#F6F4FF]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
                  Admin settings
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#C53030] hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  {signingOut ? "Signing out..." : "Sign out"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F7FC] text-[#181236]">
      {/* Desktop Deep Indigo Sidebar (fixed to viewport so it never scrolls or shifts) */}
      <aside className="hidden bg-gradient-to-b from-[#200D54] via-[#1B0A47] to-[#130633] lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block lg:w-[228px] lg:overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#130633]/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-[250px] overflow-y-auto bg-gradient-to-b from-[#200D54] via-[#1B0A47] to-[#130633] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Right Column */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-[228px]">
        {/* Top White Header Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#ECE7F8] bg-white/95 px-4 py-3 backdrop-blur-xs sm:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E6E0F8] bg-[#FAF9FF] text-[#432C9E] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6488]"
                aria-hidden="true"
              />
              <label htmlFor="admin-global-search" className="sr-only">
                Search users, sessions, or insights
              </label>
              <input
                id="admin-global-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim() && activeTab === "dashboard") {
                    setActiveTab("users");
                  }
                }}
                placeholder="Search users, sessions, or insights..."
                className="w-full rounded-xl border border-transparent bg-[#F4F2FA] py-2 pl-10 pr-4 text-sm text-[#1E1740] placeholder:text-[#7D7699] transition-colors focus:border-[#D3C7F8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {previewMode ? (
              <span className="hidden rounded-full bg-[#FFF4D6] px-2.5 py-1 text-[11px] font-bold text-[#9A6500] sm:inline-flex">
                Preview mode
              </span>
            ) : null}

            {/* Refresh */}
            <button
              type="button"
              onClick={() => void refreshDashboard()}
              disabled={refreshing}
              aria-label="Refresh admin data"
              title="Refresh data"
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#4E4670] transition-colors hover:bg-[#F4F2FA] sm:inline-flex"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin text-[#653AE4]" : ""}`}
                aria-hidden="true"
              />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((open) => !open);
                  setProfileMenuOpen(false);
                }}
                aria-label="Open notifications"
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#2D254C] transition-colors hover:bg-[#F4F2FA]"
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                {stats.recentActivity.length > 0 ? (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E53E5D] px-1 text-[9px] font-bold text-white">
                    {Math.min(9, stats.recentActivity.length)}
                  </span>
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#ECE7F8] bg-white p-3 shadow-[0_18px_45px_rgba(30,23,64,0.14)]">
                  <div className="flex items-center justify-between px-1 pb-2">
                    <p className="text-xs font-extrabold text-[#1E1740]">
                      Recent Alerts
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setShowAllActivity(true);
                        selectTab("dashboard");
                      }}
                      className="cursor-pointer text-[11px] font-bold text-[#653AE4] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-[#F3EFFB]">
                    {stats.recentActivity.slice(0, 4).map((item) => (
                      <div key={item.id} className="flex items-start gap-2.5 py-2.5">
                        {renderActivityIcon(item.type)}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#231B45]">
                            {item.text}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#7D7699]">
                            {formatRelativeTime(item.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((open) => !open);
                  setNotifOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-[#F4F2FA]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#210E52] text-xs font-extrabold text-white">
                  {adminInitial}
                </span>
                <span className="hidden text-sm font-semibold text-[#1E1740] sm:inline">
                  {adminFirstName}
                </span>
                <ChevronDown
                  className="hidden h-4 w-4 text-[#6B6488] sm:inline"
                  aria-hidden="true"
                />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#ECE7F8] bg-white p-2 shadow-[0_18px_45px_rgba(30,23,64,0.14)]">
                  <div className="border-b border-[#F3EFFB] px-3 py-2">
                    <p className="truncate text-xs font-extrabold text-[#1E1740]">
                      {adminName}
                    </p>
                    {adminEmail ? (
                      <p className="truncate text-[11px] text-[#7D7699]">
                        {adminEmail}
                      </p>
                    ) : null}
                  </div>
                  <div className="pt-1">
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#2E2750] hover:bg-[#F6F4FF]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
                      Back to Learner App
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        selectTab("settings");
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#2E2750] hover:bg-[#F6F4FF]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#C53030] hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      {signingOut ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 space-y-5 px-4 py-6 sm:px-7">
          {/* Status Toast */}
          {feedback ? (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
                feedback.type === "error"
                  ? "border-[#D94A4A]/30 bg-[#D94A4A]/10 text-[#9B2C2C]"
                  : "border-[#DDD4F6] bg-[#EFEBF9] text-[#432C9E]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {feedback.type === "error" ? (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#653AE4]"
                    aria-hidden="true"
                  />
                )}
                {feedback.text}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss message"
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* DASHBOARD OVERVIEW TAB                                         */}
          {/* ============================================================== */}
          {activeTab === "dashboard" ? (
            <>
              {/* Greeting + Date Range Selector */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D] sm:text-[30px]">
                    Welcome back, {adminFirstName}!
                  </h1>
                  <p className="mt-1 text-sm text-[#6B6488]">
                    Here&apos;s what&apos;s happening with Lingora today.
                  </p>
                </div>

                <label className="relative inline-flex w-fit items-center">
                  <Calendar
                    className="pointer-events-none absolute left-3 h-4 w-4 text-[#6B6488]"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Select date range"
                    value={growthRange}
                    onChange={(e) =>
                      setGrowthRange(e.target.value as AdminGrowthRange)
                    }
                    className="cursor-pointer appearance-none rounded-xl border border-[#E7E2F4] bg-white py-2 pl-9 pr-8 text-xs font-semibold text-[#2E2750] shadow-[0_2px_10px_rgba(30,23,64,0.03)] focus:border-[#653AE4] focus:outline-none"
                  >
                    {RANGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#6B6488]"
                    aria-hidden="true"
                  />
                </label>
              </div>

              {/* 4 Pastel KPI Cards with Sparklines */}
              <section
                aria-label="Key performance indicators"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                {/* Total Users */}
                <div className="relative overflow-hidden rounded-2xl border border-[#E7E0FA] bg-gradient-to-br from-[#F4F0FF] via-[#F2EEFF] to-[#E8E0FC] p-5 pb-0 shadow-[0_4px_18px_rgba(88,54,204,0.05)]">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C9B7FA] text-[#4C24C0]">
                      <Users className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#140F2D]">
                        {computedStats.totalUsers.toLocaleString("en-US")}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C567A]">
                          Total Users
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#148A5A]">
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          {computedStats.trends.users}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 -mx-5">
                    <KpiSparkline
                      values={stats.growthSeries[growthRange].map((p) => p.users)}
                      stroke="#7C52EE"
                      fillTop="#9F7AEA"
                      gradientId="sparkUsers"
                    />
                  </div>
                </div>

                {/* Practice Sessions */}
                <div className="relative overflow-hidden rounded-2xl border border-[#E2E7FB] bg-gradient-to-br from-[#F1F3FF] via-[#EEF1FF] to-[#E4E9FF] p-5 pb-0 shadow-[0_4px_18px_rgba(88,54,204,0.05)]">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#5B32D6] text-white">
                      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#140F2D]">
                        {computedStats.totalSessions.toLocaleString("en-US")}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C567A]">
                          Practice Sessions
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#148A5A]">
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          {computedStats.trends.sessions}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 -mx-5">
                    <KpiSparkline
                      values={stats.growthSeries[growthRange].map((p) => p.sessions)}
                      stroke="#5B69E3"
                      fillTop="#7F8DF5"
                      gradientId="sparkSessions"
                    />
                  </div>
                </div>

                {/* Completion Rate */}
                <div className="relative overflow-hidden rounded-2xl border border-[#D4F3E3] bg-gradient-to-br from-[#EEFBF4] via-[#E8FAF0] to-[#DCF5E8] p-5 pb-0 shadow-[0_4px_18px_rgba(32,163,104,0.06)]">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4CD38A] text-white">
                      <Check className="h-5 w-5 stroke-[2.8]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#140F2D]">
                        {computedStats.completionRate}%
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C567A]">
                          Completion Rate
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#148A5A]">
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          {computedStats.trends.completion}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 -mx-5">
                    <KpiSparkline
                      values={[78, 82, 80, 86, 85, 90, computedStats.completionRate || 92]}
                      stroke="#34C77B"
                      fillTop="#55DB96"
                      gradientId="sparkCompletion"
                    />
                  </div>
                </div>

                {/* Avg Session Time */}
                <div className="relative overflow-hidden rounded-2xl border border-[#F3DFF0] bg-gradient-to-br from-[#FDF2F9] via-[#FAECF6] to-[#F5E2F1] p-5 pb-0 shadow-[0_4px_18px_rgba(176,78,162,0.06)]">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#693BD8] text-white">
                      <Clock className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[26px] font-extrabold leading-none tracking-tight text-[#140F2D]">
                        {computedStats.avgSessionMinutes} min
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5C567A]">
                          Avg Session Time
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#148A5A]">
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          {computedStats.trends.avgTime}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 -mx-5">
                    <KpiSparkline
                      values={[3.2, 3.8, 3.6, 4.1, 4.3, 4.2, computedStats.avgSessionMinutes || 4.6]}
                      stroke="#C064B8"
                      fillTop="#DD8AD4"
                      gradientId="sparkTime"
                    />
                  </div>
                </div>
              </section>

              {/* Middle Row: Platform Growth + Top Skills Donut */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-5 shadow-[0_4px_20px_rgba(30,23,64,0.03)] sm:p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <BarChart3
                        className="h-5 w-5 text-[#5B32D6]"
                        aria-hidden="true"
                      />
                      <h2 className="text-base font-extrabold text-[#140F2D]">
                        Platform Growth
                      </h2>
                    </div>

                    <div className="inline-flex items-center rounded-xl bg-[#F4F1FC] p-1">
                      {(["7D", "30D", "90D", "1Y"] as const).map((range) => (
                        <button
                          key={range}
                          type="button"
                          onClick={() => setGrowthRange(range)}
                          className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all ${
                            growthRange === range
                              ? "bg-[#5B32D6] text-white shadow-xs"
                              : "text-[#5C567A] hover:text-[#1E1740]"
                          }`}
                        >
                          {range}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <PlatformGrowthChart
                      data={stats.growthSeries[growthRange]}
                      metricLabel={analyticsMetric}
                    />
                  </div>
                </section>

                <section className="flex flex-col justify-between rounded-2xl border border-[#ECE7F8] bg-white p-5 shadow-[0_4px_20px_rgba(30,23,64,0.03)] sm:p-6 xl:col-span-5">
                  <div className="flex items-center gap-2.5">
                    <Trophy
                      className="h-5 w-5 text-[#F59E0B]"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-extrabold text-[#140F2D]">
                      Top Skills Practiced
                    </h2>
                  </div>

                  <div className="mt-5 flex-1 flex items-center">
                    <SkillsDonutChart slices={stats.skillsBreakdown} />
                  </div>
                </section>
              </div>

              {/* Bottom Row: Recent Activity + Quick Actions */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-5 shadow-[0_4px_20px_rgba(30,23,64,0.03)] sm:p-6 xl:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Zap
                        className="h-5 w-5 text-[#5B32D6]"
                        aria-hidden="true"
                      />
                      <h2 className="text-base font-extrabold text-[#140F2D]">
                        Recent Activity
                      </h2>
                    </div>

                    {stats.recentActivity.length > 4 ? (
                      <button
                        type="button"
                        onClick={() => setShowAllActivity((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#5B32D6] hover:underline"
                      >
                        {showAllActivity ? "Show Less" : "View All"}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => selectTab("interviews")}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#5B32D6] hover:underline"
                      >
                        View All
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {visibleActivity.length === 0 ? (
                    <p className="mt-6 text-center text-sm text-[#7D7699]">
                      No recent platform activity recorded yet.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#F4F0FA]">
                      {visibleActivity.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {renderActivityIcon(item.type)}
                            <span className="truncate text-sm font-medium text-[#221A44]">
                              {item.text}
                            </span>
                          </div>
                          <span className="shrink-0 text-xs font-medium text-[#7D7699]">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-5 shadow-[0_4px_20px_rgba(30,23,64,0.03)] sm:p-6 xl:col-span-5">
                  <div className="flex items-center gap-2.5">
                    <Rocket
                      className="h-5 w-5 text-[#5B32D6]"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-extrabold text-[#140F2D]">
                      Quick Actions
                    </h2>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Link
                      href="/practice"
                      className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B32D6] to-[#6F44E8] px-4 py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(91,50,214,0.28)] transition-transform hover:scale-[1.01]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Start New Session
                    </Link>

                    <button
                      type="button"
                      onClick={() => selectTab("users")}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E6E0F6] bg-white px-4 py-3.5 text-sm font-bold text-[#221A44] transition-colors hover:bg-[#F6F3FE]"
                    >
                      <Users className="h-4 w-4 text-[#5B32D6]" aria-hidden="true" />
                      Manage Users
                    </button>

                    <button
                      type="button"
                      onClick={() => selectTab("analytics")}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E6E0F6] bg-white px-4 py-3.5 text-sm font-bold text-[#221A44] transition-colors hover:bg-[#F6F3FE]"
                    >
                      <BarChart3 className="h-4 w-4 text-[#5B32D6]" aria-hidden="true" />
                      View Analytics
                    </button>

                    <button
                      type="button"
                      onClick={() => selectTab("content")}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E6E0F6] bg-white px-4 py-3.5 text-sm font-bold text-[#221A44] transition-colors hover:bg-[#F6F3FE]"
                    >
                      <FileText className="h-4 w-4 text-[#5B32D6]" aria-hidden="true" />
                      Manage Content
                    </button>
                  </div>
                </section>
              </div>
            </>
          ) : null}

          {/* ============================================================== */}
          {/* USERS MANAGEMENT TAB                                           */}
          {/* ============================================================== */}
          {activeTab === "users" ? (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                    User Management
                  </h1>
                  <p className="mt-0.5 text-sm text-[#6B6488]">
                    Control learner accounts, roles, comfort levels, and access.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refreshDashboard()}
                  disabled={refreshing}
                >
                  <RefreshCw
                    className={`h-4 w-4 text-[#653AE4] ${refreshing ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {refreshing ? "Refreshing..." : "Refresh users"}
                </Button>
              </div>

              <Card className="overflow-hidden rounded-2xl border border-[#ECE7F8] p-0 shadow-[0_4px_20px_rgba(30,23,64,0.03)]">
                {/* Filter Toolbar */}
                <div className="flex flex-col gap-3 border-b border-[#EFEBF9] p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: "all", label: `All (${computedStats.totalUsers})` },
                        {
                          id: "active",
                          label: `Active (${computedStats.activeUsers})`,
                        },
                        {
                          id: "suspended",
                          label: `Suspended (${computedStats.suspendedUsers})`,
                        },
                        {
                          id: "admins",
                          label: `Admins (${computedStats.adminCount})`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          statusFilter === tab.id
                            ? "bg-gradient-to-r from-[#5B32D6] to-[#744CEB] text-white"
                            : "border border-[#E6E0F8] bg-white text-[#453E63] hover:bg-[#EFEBF9]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Sort users"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-fit rounded-full border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-1.5 text-xs font-semibold text-[#1E1740]"
                  >
                    <option value="recent">Sort: Recently active</option>
                    <option value="most_active">Sort: Most messages</option>
                    <option value="name">Sort: Name A to Z</option>
                  </select>
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EFEBF9] bg-[#FAF9FF] text-[11px] font-bold uppercase tracking-wider text-[#5C567A]">
                        <th className="px-5 py-3.5">User</th>
                        <th className="px-4 py-3.5">Role &amp; Status</th>
                        <th className="px-4 py-3.5">Level</th>
                        <th className="px-4 py-3.5">Usage</th>
                        <th className="px-4 py-3.5">Last Active</th>
                        <th className="px-5 py-3.5 text-right">Controls</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1ECFA]">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-10 text-center text-sm text-[#5C567A]"
                          >
                            No users match the current search or filter.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((user) => {
                          const isSelf = user.id === currentAdminId;
                          const busy = busyUserId === user.id;

                          return (
                            <tr
                              key={user.id}
                              className="transition-colors hover:bg-[#FAF9FF]/80"
                            >
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B32D6] to-[#8C6FF7] text-xs font-bold text-white">
                                    {getInitials(user.preferredName)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-[#1E1740]">
                                      {user.preferredName}
                                      {isSelf ? (
                                        <span className="ml-1.5 text-[10px] font-bold text-[#653AE4]">
                                          (You)
                                        </span>
                                      ) : null}
                                    </p>
                                    <p className="truncate text-xs text-[#5C567A]">
                                      {user.email}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-4">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                      user.role === "admin"
                                        ? "bg-[#EFEBF9] text-[#432C9E]"
                                        : "bg-[#F6F4FF] text-[#5C567A]"
                                    }`}
                                  >
                                    {user.role}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      user.status === "active"
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-rose-50 text-rose-700"
                                    }`}
                                  >
                                    {user.status === "active"
                                      ? "Active"
                                      : "Suspended"}
                                  </span>
                                </div>
                              </td>

                              <td className="px-4 py-4">
                                <span className="rounded-full border border-[#E6E0F8] bg-[#FAF9FF] px-2.5 py-0.5 text-xs font-semibold text-[#432C9E]">
                                  {formatLevelLabel(user.proficiencyLevel)}
                                </span>
                              </td>

                              <td className="px-4 py-4 text-xs text-[#453E63]">
                                <p className="font-semibold">
                                  {user.sessionsCount} chats ·{" "}
                                  {user.messagesCount} msgs
                                </p>
                                <p className="text-[#5C567A]">
                                  {user.practiceMinutes} min ·{" "}
                                  {user.vocabularySavedCount} words
                                </p>
                              </td>

                              <td className="px-4 py-4 text-xs text-[#5C567A]">
                                {formatDate(user.lastActiveAt)}
                              </td>

                              <td className="px-5 py-4">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedUser(user)}
                                    title="Inspect user details"
                                    aria-label={`Inspect ${user.preferredName}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E6E0F8] bg-white text-[#432C9E] hover:bg-[#EFEBF9]"
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>

                                  <button
                                    type="button"
                                    disabled={
                                      busy || (isSelf && user.role === "admin")
                                    }
                                    onClick={() =>
                                      void runUserAction(user, {
                                        action: "set_role",
                                        role:
                                          user.role === "admin"
                                            ? "learner"
                                            : "admin",
                                      })
                                    }
                                    title={
                                      user.role === "admin"
                                        ? "Demote to learner"
                                        : "Promote to admin"
                                    }
                                    aria-label={`Toggle admin role for ${user.preferredName}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E6E0F8] bg-white text-[#653AE4] hover:bg-[#EFEBF9] disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    {user.role === "admin" ? (
                                      <ShieldOff
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Shield
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={busy || isSelf}
                                    onClick={() =>
                                      void runUserAction(user, {
                                        action:
                                          user.status === "active"
                                            ? "suspend"
                                            : "unsuspend",
                                      })
                                    }
                                    title={
                                      user.status === "active"
                                        ? "Suspend user"
                                        : "Restore user"
                                    }
                                    aria-label={
                                      user.status === "active"
                                        ? `Suspend ${user.preferredName}`
                                        : `Restore ${user.preferredName}`
                                    }
                                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-white disabled:cursor-not-allowed disabled:opacity-40 ${
                                      user.status === "active"
                                        ? "border-[#E6E0F8] text-[#D97706] hover:bg-[#FFF4D6]"
                                        : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                                    }`}
                                  >
                                    {user.status === "active" ? (
                                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                    ) : (
                                      <UserCheck
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={busy || isSelf}
                                    onClick={() => setConfirmDeleteUser(user)}
                                    title="Delete user"
                                    aria-label={`Delete ${user.preferredName}`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E6E0F8] bg-white text-[#D94A4A] hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="divide-y divide-[#F1ECFA] md:hidden">
                  {filteredUsers.map((user) => {
                    const isSelf = user.id === currentAdminId;
                    return (
                      <div key={user.id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B32D6] to-[#8C6FF7] text-xs font-bold text-white">
                              {getInitials(user.preferredName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#1E1740]">
                                {user.preferredName}
                              </p>
                              <p className="truncate text-xs text-[#5C567A]">
                                {user.email}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              user.status === "active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {user.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C567A]">
                          <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 font-bold uppercase text-[#432C9E]">
                            {user.role}
                          </span>
                          <span>{formatLevelLabel(user.proficiencyLevel)}</span>
                          <span>· {user.sessionsCount} chats</span>
                          <span>· {user.messagesCount} msgs</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedUser(user)}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Inspect
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={busyUserId === user.id || isSelf}
                            onClick={() =>
                              void runUserAction(user, {
                                action:
                                  user.status === "active"
                                    ? "suspend"
                                    : "unsuspend",
                              })
                            }
                          >
                            {user.status === "active" ? "Suspend" : "Restore"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* INTERVIEWS & SESSIONS TAB                                      */}
          {/* ============================================================== */}
          {activeTab === "interviews" ? (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                    Interviews &amp; Sessions
                  </h1>
                  <p className="mt-0.5 text-sm text-[#6B6488]">
                    Review recent AI practice sessions and mock interviews.
                  </p>
                </div>
                <Link
                  href="/practice"
                  className="inline-flex w-fit items-center gap-2 rounded-full bg-gradient-to-r from-[#5B32D6] to-[#744CEB] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Launch Practice
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card className="rounded-2xl p-5">
                  <p className="text-xs font-semibold text-[#5C567A]">
                    Total Sessions
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#140F2D]">
                    {computedStats.totalSessions}
                  </p>
                </Card>
                <Card className="rounded-2xl p-5">
                  <p className="text-xs font-semibold text-[#5C567A]">
                    Completion Rate
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#148A5A]">
                    {computedStats.completionRate}%
                  </p>
                </Card>
                <Card className="rounded-2xl p-5">
                  <p className="text-xs font-semibold text-[#5C567A]">
                    Avg Session Length
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#5B32D6]">
                    {computedStats.avgSessionMinutes} min
                  </p>
                </Card>
              </div>

              <Card className="overflow-hidden rounded-2xl p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EFEBF9] bg-[#FAF9FF] text-[11px] font-bold uppercase tracking-wider text-[#5C567A]">
                        <th className="px-5 py-3.5">Session</th>
                        <th className="px-4 py-3.5">Learner</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Turns</th>
                        <th className="px-4 py-3.5">Duration</th>
                        <th className="px-5 py-3.5 text-right">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1ECFA]">
                      {filteredSessions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-10 text-center text-sm text-[#5C567A]"
                          >
                            No sessions recorded yet.
                          </td>
                        </tr>
                      ) : (
                        filteredSessions.map((session) => (
                          <tr
                            key={session.id}
                            className="hover:bg-[#FAF9FF]/80"
                          >
                            <td className="px-5 py-3.5 font-bold text-[#1E1740]">
                              {session.title}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#5C567A]">
                              <p className="font-semibold text-[#2E2750]">
                                {session.userName}
                              </p>
                              <p>{session.userEmail}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                                  session.status === "completed"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-[#EFEBF9] text-[#432C9E]"
                                }`}
                              >
                                {session.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs font-semibold text-[#453E63]">
                              {session.messageCount} msgs
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#5C567A]">
                              {session.durationMinutes} min
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-[#5C567A]">
                              {formatRelativeTime(session.updatedAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* ANALYTICS TAB                                                  */}
          {/* ============================================================== */}
          {activeTab === "analytics" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                    Platform Analytics
                  </h1>
                  <p className="mt-0.5 text-sm text-[#6B6488]">
                    Deep dive into growth, learner fluency levels, and skill
                    distribution.
                  </p>
                </div>

                <div className="inline-flex items-center rounded-xl bg-white p-1 border border-[#E7E2F4]">
                  {(
                    [
                      { id: "users", label: "Users" },
                      { id: "sessions", label: "Sessions" },
                      { id: "messages", label: "Messages" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAnalyticsMetric(m.id)}
                      className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold ${
                        analyticsMetric === m.id
                          ? "bg-[#5B32D6] text-white"
                          : "text-[#5C567A] hover:text-[#1E1740]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#140F2D]">
                      Growth Over Time ({analyticsMetric})
                    </h2>
                    <div className="inline-flex rounded-xl bg-[#F4F1FC] p-1">
                      {(["7D", "30D", "90D", "1Y"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setGrowthRange(r)}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold ${
                            growthRange === r
                              ? "bg-[#5B32D6] text-white"
                              : "text-[#5C567A]"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4">
                    <PlatformGrowthChart
                      data={stats.growthSeries[growthRange]}
                      metricLabel={analyticsMetric}
                    />
                  </div>
                </section>

                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-6 xl:col-span-5">
                  <h2 className="text-base font-extrabold text-[#140F2D]">
                    Learner Level Distribution
                  </h2>
                  <div className="mt-5 space-y-3.5">
                    {levelDistribution.map((item) => (
                      <div key={item.value} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-[#2E2750]">{item.label}</span>
                          <span className="text-[#5B32D6]">
                            {item.count} user{item.count === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1ECFA]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5B32D6] to-[#9878F8] transition-all"
                            style={{ width: `${Math.max(4, item.widthPct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-6 xl:col-span-7">
                  <h2 className="text-base font-extrabold text-[#140F2D]">
                    Daily Messages (Last 7 Days)
                  </h2>
                  <div className="mt-5 flex h-44 items-end justify-between gap-2 px-1 sm:gap-4">
                    {stats.dailyActivity.map((day) => {
                      const heightPct =
                        day.messages > 0
                          ? Math.max(
                              12,
                              Math.round((day.messages / maxDailyMessages) * 100)
                            )
                          : 6;
                      return (
                        <div
                          key={day.date}
                          className="flex flex-1 flex-col items-center gap-1.5"
                          title={`${day.label}: ${day.messages} messages`}
                        >
                          <span className="text-[10px] font-bold text-[#5C567A]">
                            {day.messages}
                          </span>
                          <div className="flex h-32 w-full items-end justify-center">
                            <div
                              className="w-full max-w-[36px] rounded-t-xl bg-gradient-to-t from-[#5B32D6] to-[#9878F8]"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-[#5C567A]">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#ECE7F8] bg-white p-6 xl:col-span-5">
                  <h2 className="text-base font-extrabold text-[#140F2D]">
                    Top Skills Practiced
                  </h2>
                  <div className="mt-5">
                    <SkillsDonutChart slices={stats.skillsBreakdown} />
                  </div>
                </section>
              </div>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* CONTENT TAB                                                    */}
          {/* ============================================================== */}
          {activeTab === "content" ? (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                    Practice Content Library
                  </h1>
                  <p className="mt-0.5 text-sm text-[#6B6488]">
                    Browse active Lingora conversation scenarios and AI
                    partners.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {scenarioCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setContentCategory(cat)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold capitalize ${
                        contentCategory === cat
                          ? "bg-[#5B32D6] text-white"
                          : "border border-[#E6E0F8] bg-white text-[#453E63] hover:bg-[#EFEBF9]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredScenarios.map((scenario) => {
                  const usageCount = stats.recentSessions.filter((s) =>
                    s.title.toLowerCase().includes(scenario.title.toLowerCase().slice(0, 12))
                  ).length;
                  return (
                    <Card
                      key={scenario.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#ECE7F8] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#432C9E]">
                            {scenario.category}
                          </span>
                          <span className="text-[11px] font-semibold text-[#7D7699]">
                            {scenario.estimatedMinutes} min
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-extrabold text-[#140F2D]">
                          {scenario.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5C567A]">
                          {scenario.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#F3EFFB] pt-3 text-xs">
                        <span className="font-semibold text-[#432C9E]">
                          {formatLevelLabel(scenario.recommendedLevel)} ·{" "}
                          {scenario.persona?.name ?? "AI Coach"}
                        </span>
                        <span className="font-bold text-[#7D7699]">
                          {usageCount} recent
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* SETTINGS TAB                                                   */}
          {/* ============================================================== */}
          {activeTab === "settings" ? (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                  Admin Settings
                </h1>
                <p className="mt-0.5 text-sm text-[#6B6488]">
                  Platform health, environment status, and access configuration.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card className="rounded-2xl p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFEBF9] text-[#5B32D6]">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-sm font-extrabold text-[#140F2D]">
                        Supabase Connection
                      </h2>
                      <p className="text-xs text-[#6B6488]">
                        {previewMode
                          ? "Running in local preview mode"
                          : "Connected to live Supabase project"}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <MessageSquare className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-sm font-extrabold text-[#140F2D]">
                        AI Coach Provider
                      </h2>
                      <p className="text-xs text-[#6B6488]">
                        Active engine: {aiProviderLabel}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="rounded-2xl p-5">
                  <h2 className="text-sm font-extrabold text-[#140F2D]">
                    Admin Allowlist
                  </h2>
                  <p className="mt-1.5 text-xs text-[#5C567A]">
                    Configured emails in{" "}
                    <code className="rounded bg-[#F6F4FF] px-1.5 py-0.5">
                      LINGORA_ADMIN_EMAILS
                    </code>
                    : <strong>{adminEmailsCount}</strong>
                  </p>
                  <p className="mt-2 text-xs text-[#7D7699]">
                    Admins can also be promoted or demoted directly from the
                    Users tab using Supabase{" "}
                    <code className="rounded bg-[#F6F4FF] px-1 py-0.5">
                      app_metadata.role
                    </code>
                    .
                  </p>
                </Card>

                <Card className="flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#140F2D]">
                      Learner Profile Preferences
                    </h2>
                    <p className="mt-1.5 text-xs text-[#5C567A]">
                      Update your personal photo, display name, and learning
                      goals.
                    </p>
                  </div>
                  <div className="mt-4">
                    <Link
                      href="/settings"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B32D6] hover:underline"
                    >
                      Open Profile Settings
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              </div>
            </div>
          ) : null}

          {/* ============================================================== */}
          {/* BILLING TAB                                                    */}
          {/* ============================================================== */}
          {activeTab === "billing" ? (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#140F2D]">
                  Billing &amp; Plan Overview
                </h1>
                <p className="mt-0.5 text-sm text-[#6B6488]">
                  Review workspace capacity and Lingora Pro capabilities.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Card className="rounded-2xl border border-[#ECE7F8] p-6">
                  <span className="rounded-full bg-[#EFEBF9] px-3 py-1 text-[11px] font-bold text-[#432C9E]">
                    Current Workspace
                  </span>
                  <h2 className="mt-3 text-xl font-extrabold text-[#140F2D]">
                    Lingora Core
                  </h2>
                  <p className="mt-1 text-sm text-[#5C567A]">
                    Includes AI practice conversations, mock interview coaching,
                    vocabulary saving, and user management.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs font-medium text-[#2E2750]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#34C77B]" aria-hidden="true" />
                      Up to 200 active learners synced per admin load
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#34C77B]" aria-hidden="true" />
                      Live Gemini coaching &amp; interview evaluation
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#34C77B]" aria-hidden="true" />
                      Role-based admin controls &amp; suspension
                    </li>
                  </ul>
                </Card>

                <Card className="rounded-2xl border-0 bg-gradient-to-br from-[#2A1468] via-[#3A1E8A] to-[#5B32D6] p-6 text-white shadow-[0_14px_36px_rgba(61,33,144,0.28)]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-[#FFD06B]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Lingora Pro
                  </span>
                  <h2 className="mt-3 text-xl font-extrabold">
                    Unlock advanced analytics &amp; scaling
                  </h2>
                  <p className="mt-1 text-sm text-[#DFD8FC]">
                    Designed for schools, bootcamps, and teams running cohorts.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs font-medium text-[#EFEBF9]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#4CD38A]" aria-hidden="true" />
                      Cohort export reports &amp; scheduled summaries
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#4CD38A]" aria-hidden="true" />
                      Custom interview rubrics &amp; scenario authoring
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#4CD38A]" aria-hidden="true" />
                      Priority AI throughput &amp; multi-admin audit log
                    </li>
                  </ul>
                  <p className="mt-5 text-[11px] text-[#CFC4F0]">
                    Plan preview only. Connect Stripe or your billing provider
                    when ready for paid subscriptions.
                  </p>
                </Card>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* User Inspector Modal */}
      {selectedUser ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedUser.preferredName} details`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1740]/45 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedUser(null);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#E6E0F8] bg-[#F6F4FF] p-5 shadow-[0_24px_64px_rgba(30,23,64,0.28)] sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5B32D6] to-[#8C6FF7] text-base font-bold text-white">
                  {getInitials(selectedUser.preferredName)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-extrabold text-[#1E1740]">
                    {selectedUser.preferredName}
                  </h2>
                  <p className="truncate text-xs text-[#5C567A]">
                    {selectedUser.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user inspector"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DCD4F4] bg-white text-[#432C9E] hover:bg-[#EFEBF9]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <Card className="p-3.5 text-center">
                <p className="text-xl font-extrabold text-[#1E1740]">
                  {selectedUser.sessionsCount}
                </p>
                <p className="text-[11px] text-[#5C567A]">Conversations</p>
              </Card>
              <Card className="p-3.5 text-center">
                <p className="text-xl font-extrabold text-[#1E1740]">
                  {selectedUser.messagesCount}
                </p>
                <p className="text-[11px] text-[#5C567A]">Messages</p>
              </Card>
              <Card className="p-3.5 text-center">
                <p className="text-xl font-extrabold text-[#1E1740]">
                  {selectedUser.vocabularySavedCount}
                </p>
                <p className="text-[11px] text-[#5C567A]">Words Saved</p>
              </Card>
            </div>

            <Card className="mt-4 space-y-4 p-5">
              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-bold text-[#5C567A]">Joined</span>
                  <p className="mt-0.5 font-semibold text-[#1E1740]">
                    {formatDate(selectedUser.createdAt)}
                  </p>
                </div>
                <div>
                  <span className="font-bold text-[#5C567A]">Retention</span>
                  <p className="mt-0.5 font-semibold text-[#1E1740]">
                    {selectedUser.transcriptRetentionDays} days
                  </p>
                </div>
                <div>
                  <span className="font-bold text-[#5C567A]">
                    Explanation Language
                  </span>
                  <p className="mt-0.5 font-semibold uppercase text-[#1E1740]">
                    {selectedUser.explanationLanguageCode}
                  </p>
                </div>
                <div>
                  <span className="font-bold text-[#5C567A]">Onboarding</span>
                  <p className="mt-0.5 font-semibold text-[#1E1740]">
                    {selectedUser.onboardingCompleted ? "Completed" : "Pending"}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#EFEBF9] pt-4">
                <label
                  htmlFor="admin-level-select"
                  className="block text-xs font-bold text-[#1E1740]"
                >
                  Adjust learner comfort level
                </label>
                <select
                  id="admin-level-select"
                  value={selectedUser.proficiencyLevel}
                  disabled={busyUserId === selectedUser.id}
                  onChange={(e) =>
                    void runUserAction(selectedUser, {
                      action: "update_level",
                      proficiencyLevel: e.target.value as ProficiencyLevel,
                    })
                  }
                  className="mt-1.5 w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-3.5 py-2 text-sm text-[#1E1740]"
                >
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            </Card>

            <Card className="mt-4 p-5">
              <h3 className="text-sm font-bold text-[#1E1740]">
                Recent conversations
              </h3>
              {selectedUser.recentConversations.length === 0 ? (
                <p className="mt-2 text-xs text-[#5C567A]">
                  No conversations recorded for this user yet.
                </p>
              ) : (
                <ul className="mt-2.5 divide-y divide-[#F1ECFA] text-xs">
                  {selectedUser.recentConversations.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <p className="font-bold text-[#1E1740]">{c.title}</p>
                        <p className="text-[#5C567A]">
                          {c.messageCount} messages · {formatDate(c.updatedAt)}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#EFEBF9] px-2.5 py-0.5 text-[10px] font-bold capitalize text-[#432C9E]">
                        {c.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyUserId === selectedUser.id}
                onClick={() =>
                  void runUserAction(selectedUser, { action: "clear_history" })
                }
              >
                Clear user chats
              </Button>

              <div className="flex flex-wrap gap-2">
                {selectedUser.id !== currentAdminId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyUserId === selectedUser.id}
                    onClick={() =>
                      void runUserAction(selectedUser, {
                        action:
                          selectedUser.status === "active"
                            ? "suspend"
                            : "unsuspend",
                      })
                    }
                  >
                    {selectedUser.status === "active"
                      ? "Suspend account"
                      : "Restore account"}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setSelectedUser(null)}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Delete Modal */}
      {confirmDeleteUser ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete user"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1740]/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteUser(null);
          }}
        >
          <Card className="w-full max-w-md rounded-[26px] p-6">
            <h2 className="text-lg font-extrabold text-[#9B2C2C]">
              Delete user account?
            </h2>
            <p className="mt-2 text-sm text-[#5C567A]">
              This permanently removes{" "}
              <strong className="text-[#1E1740]">
                {confirmDeleteUser.preferredName}
              </strong>{" "}
              ({confirmDeleteUser.email}), all conversations, vocabulary, and
              progress.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteUser(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={busyUserId === confirmDeleteUser.id}
                onClick={() => void handleDeleteUser(confirmDeleteUser)}
              >
                {busyUserId === confirmDeleteUser.id
                  ? "Deleting..."
                  : "Delete permanently"}
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
