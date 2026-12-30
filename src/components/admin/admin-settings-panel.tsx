"use client";

import {
  Activity,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudUpload,
  Globe,
  Mail,
  MapPin,
  Megaphone,
  Palette,
  Plug,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Settings,
  ShieldCheck,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import type { AdminUserSummary } from "@/lib/data/admin-queries";

type SettingsSubTab =
  | "general"
  | "appearance"
  | "features"
  | "integrations"
  | "security"
  | "system";

const STORAGE_KEY = "lingora.admin.platformSettings.v1";

const platformSettingsSchema = z.object({
  platformName: z.string().trim().min(1).max(60),
  tagline: z.string().trim().max(80),
  description: z.string().max(200),
  logoDataUrl: z.string().max(400_000).nullable(),
  defaultLanguage: z.enum(["en", "am"]),
  defaultRegion: z.enum(["global", "et", "us", "eu"]),
  timezone: z.string().min(1).max(60),
  emailNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
  marketingUpdates: z.boolean(),
  enableAnalytics: z.boolean(),
  enableBehaviorTracking: z.boolean(),
  dataRetentionPeriod: z.enum(["30d", "90d", "6m", "12m", "24m"]),
  // Appearance
  compactTables: z.boolean(),
  showWelcomeBanner: z.boolean(),
  accentPreset: z.enum(["violet", "indigo", "iris"]),
  // Features
  enableInterviewCoach: z.boolean(),
  enableVideoAvatar: z.boolean(),
  enableVoiceAutoSend: z.boolean(),
  enableAmharicNotes: z.boolean(),
  enableVocabularySaver: z.boolean(),
});

type PlatformSettingsState = z.infer<typeof platformSettingsSchema>;

const DEFAULT_SETTINGS: PlatformSettingsState = {
  platformName: "Lingora",
  tagline: "Learn. Speak. Belong.",
  description:
    "Your AI-powered language learning companion for real-life conversations.",
  logoDataUrl: null,
  defaultLanguage: "en",
  defaultRegion: "global",
  timezone: "UTC+00:00",
  emailNotifications: true,
  inAppNotifications: true,
  marketingUpdates: false,
  enableAnalytics: true,
  enableBehaviorTracking: true,
  dataRetentionPeriod: "12m",
  compactTables: false,
  showWelcomeBanner: true,
  accentPreset: "violet",
  enableInterviewCoach: true,
  enableVideoAvatar: true,
  enableVoiceAutoSend: true,
  enableAmharicNotes: true,
  enableVocabularySaver: true,
};

const SUB_TABS: ReadonlyArray<{
  id: SettingsSubTab;
  label: string;
  icon: typeof Settings;
}> = [
  { id: "general", label: "General", icon: Settings },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "features", label: "Features", icon: Star },
  { id: "integrations", label: "Integrations", icon: Plug },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "system", label: "System", icon: Server },
];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B32D6] ${
        checked
          ? "bg-gradient-to-r from-[#5B32D6] to-[#7448EE]"
          : "bg-[#DFD9F2]"
      }`}
    >
      <span
        className={`h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(24,18,54,0.18)] transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

interface AdminSettingsPanelProps {
  previewMode: boolean;
  serviceRoleConfigured: boolean;
  aiProviderLabel: string;
  adminEmailsCount: number;
  users: AdminUserSummary[];
  currentAdminId: string;
  totalSessions: number;
  refreshing: boolean;
  onRefresh: () => void;
  onManageAdmins: () => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

export function AdminSettingsPanel({
  previewMode,
  serviceRoleConfigured,
  aiProviderLabel,
  adminEmailsCount,
  users,
  currentAdminId,
  totalSessions,
  refreshing,
  onRefresh,
  onManageAdmins,
  onNotify,
}: AdminSettingsPanelProps) {
  const [subTab, setSubTab] = useState<SettingsSubTab>("general");
  const [settings, setSettings] =
    useState<PlatformSettingsState>(DEFAULT_SETTINGS);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = platformSettingsSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        setSettings(parsed.data);
      }
    } catch {
      // Ignore invalid local storage state
    }
  }, []);

  function updateField<K extends keyof PlatformSettingsState>(
    key: K,
    value: PlatformSettingsState[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(null);
  }

  function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("error", "Please choose a valid image file for the logo.");
      return;
    }
    if (file.size > 280_000) {
      onNotify("error", "Logo image must be smaller than 280 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField("logoDataUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function handleSave() {
    const parsed = platformSettingsSchema.safeParse(settings);
    if (!parsed.success) {
      onNotify(
        "error",
        "Please check your platform name and description before saving."
      );
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
      setSettings(parsed.data);
      setSavedNotice("Settings saved");
      onNotify("success", "Admin platform settings saved.");
    } catch {
      onNotify("error", "Unable to save settings in browser storage.");
    }
  }

  function handleReset() {
    setSettings(DEFAULT_SETTINGS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setSavedNotice("Defaults restored");
    onNotify("success", "Settings reset to defaults.");
  }

  const adminUsers = users.filter((u) => u.role === "admin");
  const activeCount = users.filter((u) => u.status === "active").length;
  const suspendedCount = users.filter((u) => u.status === "suspended").length;

  return (
    <div className="space-y-5 pb-4">
      {/* Pill Sub-Navigation */}
      <nav
        aria-label="Settings sections"
        className="flex flex-wrap items-center gap-2.5 sm:gap-3"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all ${
                active
                  ? "bg-gradient-to-r from-[#6C41F0] to-[#5329D4] text-white shadow-[0_8px_22px_rgba(91,50,214,0.32)]"
                  : "border border-[#E8E1FA] bg-white/95 text-[#221A44] shadow-[0_2px_10px_rgba(45,23,115,0.04)] hover:bg-[#F5F1FE]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-white" : "text-[#6338E5]"}`}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================== */}
      {/* GENERAL TAB                                                        */}
      {/* ================================================================== */}
      {subTab === "general" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Platform Information */}
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2ECFF] text-[#5F35E2]">
                <Settings className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#151030]">
                  Platform Information
                </h2>
                <p className="text-xs font-medium text-[#6B6488]">
                  Manage the basic information about your platform.
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row">
              {/* Logo box + Change Logo */}
              <div className="flex shrink-0 flex-col items-center gap-2.5 sm:w-[132px]">
                <div className="flex h-[112px] w-[112px] items-center justify-center rounded-2xl border border-[#ECE6FA] bg-gradient-to-br from-[#F7F4FF] to-[#EFE9FF] p-3">
                  <div className="relative h-full w-full">
                    <Image
                      src={settings.logoDataUrl || "/images/lingora-owl-logo.svg"}
                      alt="Platform logo"
                      fill
                      unoptimized
                      sizes="88px"
                      className="object-contain"
                    />
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E6DFFA] bg-[#FAF8FF] px-3 py-1.5 text-xs font-bold text-[#221A44] transition-colors hover:bg-[#EFE9FE]"
                >
                  <CloudUpload
                    className="h-3.5 w-3.5 text-[#6035DD]"
                    aria-hidden="true"
                  />
                  Change Logo
                </button>
              </div>

              {/* Fields */}
              <div className="min-w-0 flex-1 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-platform-name"
                      className="mb-1.5 block text-xs font-bold text-[#231B45]"
                    >
                      Platform Name
                    </label>
                    <input
                      id="admin-platform-name"
                      type="text"
                      maxLength={60}
                      value={settings.platformName}
                      onChange={(e) =>
                        updateField("platformName", e.target.value)
                      }
                      className="w-full rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] px-3.5 py-2.5 text-sm font-medium text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-platform-tagline"
                      className="mb-1.5 block text-xs font-bold text-[#231B45]"
                    >
                      Tagline
                    </label>
                    <input
                      id="admin-platform-tagline"
                      type="text"
                      maxLength={80}
                      value={settings.tagline}
                      onChange={(e) => updateField("tagline", e.target.value)}
                      className="w-full rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] px-3.5 py-2.5 text-sm font-medium text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-platform-description"
                    className="mb-1.5 block text-xs font-bold text-[#231B45]"
                  >
                    Description
                  </label>
                  <div className="relative">
                    <textarea
                      id="admin-platform-description"
                      rows={3}
                      maxLength={200}
                      value={settings.description}
                      onChange={(e) =>
                        updateField("description", e.target.value)
                      }
                      className="w-full resize-none rounded-xl border border-[#E4DDF8] bg-[#F8F6FE] px-3.5 py-2.5 pr-14 text-sm font-medium leading-relaxed text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                    />
                    <span className="pointer-events-none absolute bottom-2.5 right-3 text-[11px] font-semibold text-[#7A7298]">
                      {settings.description.length}/200
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Language & Locale */}
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2ECFF] text-[#5F35E2]">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#151030]">
                  Language &amp; Locale
                </h2>
                <p className="text-xs font-medium text-[#6B6488]">
                  Set the default language and regional preferences.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-default-language"
                    className="mb-1.5 block text-xs font-bold text-[#231B45]"
                  >
                    Default Language
                  </label>
                  <div className="relative">
                    <Globe
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F35E2]"
                      aria-hidden="true"
                    />
                    <select
                      id="admin-default-language"
                      value={settings.defaultLanguage}
                      onChange={(e) =>
                        updateField(
                          "defaultLanguage",
                          e.target.value as "en" | "am"
                        )
                      }
                      className="w-full cursor-pointer appearance-none rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] py-2.5 pl-10 pr-9 text-sm font-semibold text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                    >
                      <option value="en">English (EN)</option>
                      <option value="am">Amharic (AM)</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6488]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-default-region"
                    className="mb-1.5 block text-xs font-bold text-[#231B45]"
                  >
                    Default Region
                  </label>
                  <div className="relative">
                    <MapPin
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F35E2]"
                      aria-hidden="true"
                    />
                    <select
                      id="admin-default-region"
                      value={settings.defaultRegion}
                      onChange={(e) =>
                        updateField(
                          "defaultRegion",
                          e.target.value as "global" | "et" | "us" | "eu"
                        )
                      }
                      className="w-full cursor-pointer appearance-none rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] py-2.5 pl-10 pr-9 text-sm font-semibold text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                    >
                      <option value="global">Global</option>
                      <option value="et">Ethiopia (ET)</option>
                      <option value="us">United States (US)</option>
                      <option value="eu">Europe (EU)</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6488]"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-timezone"
                  className="mb-1.5 block text-xs font-bold text-[#231B45]"
                >
                  Timezone
                </label>
                <div className="relative">
                  <Clock
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F35E2]"
                    aria-hidden="true"
                  />
                  <select
                    id="admin-timezone"
                    value={settings.timezone}
                    onChange={(e) => updateField("timezone", e.target.value)}
                    className="w-full cursor-pointer appearance-none rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] py-2.5 pl-10 pr-9 text-sm font-semibold text-[#181236] focus:border-[#6035DD] focus:bg-white focus:outline-none"
                  >
                    <option value="UTC+00:00">
                      (UTC+00:00) Coordinated Universal Time
                    </option>
                    <option value="UTC+03:00">
                      (UTC+03:00) East Africa Time (Addis Ababa)
                    </option>
                    <option value="UTC-05:00">
                      (UTC-05:00) Eastern Time (US &amp; Canada)
                    </option>
                    <option value="UTC+01:00">
                      (UTC+01:00) Central European Time
                    </option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6488]"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Notifications */}
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2ECFF] text-[#5F35E2]">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#151030]">
                  Notifications
                </h2>
                <p className="text-xs font-medium text-[#6B6488]">
                  Configure notification preferences for your users and admins.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      Email Notifications
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      Send important updates via email.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.emailNotifications}
                  onChange={(val) => updateField("emailNotifications", val)}
                  label="Email Notifications"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      In-App Notifications
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      Show notifications within the platform.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.inAppNotifications}
                  onChange={(val) => updateField("inAppNotifications", val)}
                  label="In-App Notifications"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <Megaphone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      Marketing Updates
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      Send product news and offers.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.marketingUpdates}
                  onChange={(val) => updateField("marketingUpdates", val)}
                  label="Marketing Updates"
                />
              </div>
            </div>
          </section>

          {/* Analytics & Tracking */}
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2ECFF] text-[#5F35E2]">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#151030]">
                  Analytics &amp; Tracking
                </h2>
                <p className="text-xs font-medium text-[#6B6488]">
                  Manage data collection and analytics settings.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      Enable Analytics
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      Track platform usage and improve the experience.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.enableAnalytics}
                  onChange={(val) => updateField("enableAnalytics", val)}
                  label="Enable Analytics"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      Enable User Behavior Tracking
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      Collect anonymous user behavior data.
                    </p>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.enableBehaviorTracking}
                  onChange={(val) =>
                    updateField("enableBehaviorTracking", val)
                  }
                  label="Enable User Behavior Tracking"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FE] text-[#5F35E2]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1438]">
                      Data Retention Period
                    </p>
                    <p className="text-xs text-[#6B6488]">
                      How long to keep analytics data.
                    </p>
                  </div>
                </div>

                <div className="relative w-36 shrink-0">
                  <select
                    aria-label="Data Retention Period"
                    value={settings.dataRetentionPeriod}
                    onChange={(e) =>
                      updateField(
                        "dataRetentionPeriod",
                        e.target.value as "30d" | "90d" | "6m" | "12m" | "24m"
                      )
                    }
                    className="w-full cursor-pointer appearance-none rounded-xl border border-[#E4DDF8] bg-[#FCFBFD] py-2 pl-3.5 pr-8 text-xs font-bold text-[#181236] focus:border-[#6035DD] focus:outline-none"
                  >
                    <option value="30d">30 days</option>
                    <option value="90d">90 days</option>
                    <option value="6m">6 months</option>
                    <option value="12m">12 months</option>
                    <option value="24m">24 months</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B6488]"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {/* ================================================================== */}
      {/* APPEARANCE TAB                                                     */}
      {/* ================================================================== */}
      {subTab === "appearance" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <h2 className="text-base font-extrabold text-[#151030]">
              Brand Accent Theme
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6488]">
              Choose the highlight palette used across admin controls.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {(
                [
                  { id: "violet", label: "Royal Violet", swatch: "#5B32D6" },
                  { id: "indigo", label: "Deep Indigo", swatch: "#3730A3" },
                  { id: "iris", label: "Soft Iris", swatch: "#7C52EE" },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateField("accentPreset", preset.id)}
                  className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                    settings.accentPreset === preset.id
                      ? "border-[#5B32D6] bg-[#F5F1FE] shadow-xs"
                      : "border-[#E8E1FA] bg-white hover:bg-[#FAF8FF]"
                  }`}
                >
                  <span
                    className="block h-7 w-7 rounded-full"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span className="mt-2 block text-xs font-bold text-[#1A1438]">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <h2 className="text-base font-extrabold text-[#151030]">
              Display Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6488]">
              Adjust layout density and dashboard widgets.
            </p>
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#1A1438]">
                    Show Welcome Banner
                  </p>
                  <p className="text-xs text-[#6B6488]">
                    Display greeting and date range summary on Dashboard.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.showWelcomeBanner}
                  onChange={(val) => updateField("showWelcomeBanner", val)}
                  label="Show Welcome Banner"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#1A1438]">
                    Compact Data Tables
                  </p>
                  <p className="text-xs text-[#6B6488]">
                    Show tighter row spacing in Users and Sessions tables.
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.compactTables}
                  onChange={(val) => updateField("compactTables", val)}
                  label="Compact Data Tables"
                />
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {/* ================================================================== */}
      {/* FEATURES TAB                                                       */}
      {/* ================================================================== */}
      {subTab === "features" ? (
        <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
          <h2 className="text-base font-extrabold text-[#151030]">
            Learning Modules &amp; AI Capabilities
          </h2>
          <p className="mt-0.5 text-xs text-[#6B6488]">
            Manage default feature visibility across learner sessions.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {(
              [
                {
                  key: "enableInterviewCoach",
                  title: "AI Mock Interview Coach",
                  desc: "Adaptive technical interviewing and professional English notes.",
                },
                {
                  key: "enableVideoAvatar",
                  title: "3D Video Avatar Mode",
                  desc: "Interactive Three.js avatar conversation mode with webcam.",
                },
                {
                  key: "enableVoiceAutoSend",
                  title: "Hands-Free Voice Auto-Send",
                  desc: "Continuous speech listening with gentle pause detection.",
                },
                {
                  key: "enableAmharicNotes",
                  title: "Amharic Gentle Explanations",
                  desc: "Allow learners to toggle helpful Amharic coaching notes.",
                },
                {
                  key: "enableVocabularySaver",
                  title: "Vocabulary Notebook",
                  desc: "Let learners save useful phrases directly from chats.",
                },
              ] as const
            ).map((feat) => (
              <div
                key={feat.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#EFEBF9] bg-[#FCFBFD] p-4"
              >
                <div>
                  <p className="text-sm font-bold text-[#1A1438]">
                    {feat.title}
                  </p>
                  <p className="text-xs text-[#6B6488]">{feat.desc}</p>
                </div>
                <ToggleSwitch
                  checked={settings[feat.key]}
                  onChange={(val) => updateField(feat.key, val)}
                  label={feat.title}
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* ================================================================== */}
      {/* INTEGRATIONS TAB                                                   */}
      {/* ================================================================== */}
      {subTab === "integrations" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <span className="inline-flex rounded-full bg-[#F2ECFF] px-3 py-1 text-[11px] font-bold text-[#5F35E2]">
              Database &amp; Auth
            </span>
            <h3 className="mt-3 text-base font-extrabold text-[#151030]">
              Supabase
            </h3>
            <p className="mt-1 text-xs text-[#6B6488]">
              {previewMode
                ? "Running in local preview mode without live credentials."
                : "Connected for authentication, profiles, and conversation history."}
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#148A5A]">
              <span
                className={`h-2 w-2 rounded-full ${previewMode ? "bg-amber-500" : "bg-emerald-500"}`}
              />
              {previewMode ? "Preview Mode" : "Connected"}
            </p>
          </section>

          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <span className="inline-flex rounded-full bg-[#F2ECFF] px-3 py-1 text-[11px] font-bold text-[#5F35E2]">
              AI Engine
            </span>
            <h3 className="mt-3 text-base font-extrabold text-[#151030]">
              {aiProviderLabel}
            </h3>
            <p className="mt-1 text-xs text-[#6B6488]">
              Powers natural English conversations, coaching feedback, and mock
              interviews.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#148A5A]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Active Provider
            </p>
          </section>

          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-5 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <span className="inline-flex rounded-full bg-[#F2ECFF] px-3 py-1 text-[11px] font-bold text-[#5F35E2]">
              Admin Directory
            </span>
            <h3 className="mt-3 text-base font-extrabold text-[#151030]">
              Service Role API
            </h3>
            <p className="mt-1 text-xs text-[#6B6488]">
              Enables server-side user listing, role promotion, suspension, and
              cleanup.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#432C9E]">
              <span
                className={`h-2 w-2 rounded-full ${serviceRoleConfigured ? "bg-emerald-500" : "bg-amber-500"}`}
              />
              {serviceRoleConfigured ? "Configured" : "Not configured"}
            </p>
          </section>
        </div>
      ) : null}

      {/* ================================================================== */}
      {/* SECURITY TAB                                                       */}
      {/* ================================================================== */}
      {subTab === "security" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <h2 className="text-base font-extrabold text-[#151030]">
              Admin Allowlist &amp; Access
            </h2>
            <p className="mt-1 text-xs text-[#6B6488]">
              Configured emails in{" "}
              <code className="rounded bg-[#F5F1FE] px-1.5 py-0.5 text-[#432C9E]">
                LINGORA_ADMIN_EMAILS
              </code>
              : <strong>{adminEmailsCount}</strong>
            </p>
            <p className="mt-2 text-xs text-[#6B6488]">
              Self-protection is active: admins cannot suspend, demote, or
              delete their own signed-in account.
            </p>
            <button
              type="button"
              onClick={onManageAdmins}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E4DDF8] bg-[#FAF8FF] px-4 py-2 text-xs font-bold text-[#432C9E] hover:bg-[#EFE9FE]"
            >
              Manage Admin Roles in Users
            </button>
          </section>

          <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
            <h2 className="text-base font-extrabold text-[#151030]">
              Current Administrators ({adminUsers.length})
            </h2>
            <ul className="mt-4 divide-y divide-[#F3EFFB]">
              {adminUsers.map((admin) => (
                <li
                  key={admin.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#1A1438]">
                      {admin.preferredName}
                      {admin.id === currentAdminId ? (
                        <span className="ml-1.5 text-[#6035DD]">(You)</span>
                      ) : null}
                    </p>
                    <p className="truncate text-[#6B6488]">{admin.email}</p>
                  </div>
                  <span className="rounded-full bg-[#F2ECFF] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#432C9E]">
                    Admin
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {/* ================================================================== */}
      {/* SYSTEM TAB                                                         */}
      {/* ================================================================== */}
      {subTab === "system" ? (
        <section className="rounded-[24px] border border-[#EBE5FB] bg-white p-6 shadow-[0_8px_28px_rgba(45,23,115,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#151030]">
                System Snapshot
              </h2>
              <p className="text-xs text-[#6B6488]">
                Live workspace counts and personal account preferences.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E4DDF8] bg-[#FAF8FF] px-4 py-2 text-xs font-bold text-[#231B45] hover:bg-[#EFE9FE]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#5F35E2] ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {refreshing ? "Refreshing..." : "Refresh Data"}
              </button>
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F2ECFF] px-4 py-2 text-xs font-bold text-[#432C9E] hover:bg-[#E7DCFF]"
              >
                Learner Profile Settings
              </Link>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#EFEBF9] bg-[#FCFBFD] p-4">
              <p className="text-xs font-semibold text-[#6B6488]">Total Users</p>
              <p className="mt-1 text-2xl font-extrabold text-[#151030]">
                {users.length}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EFEBF9] bg-[#FCFBFD] p-4">
              <p className="text-xs font-semibold text-[#6B6488]">Active</p>
              <p className="mt-1 text-2xl font-extrabold text-[#148A5A]">
                {activeCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EFEBF9] bg-[#FCFBFD] p-4">
              <p className="text-xs font-semibold text-[#6B6488]">Suspended</p>
              <p className="mt-1 text-2xl font-extrabold text-[#C53030]">
                {suspendedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EFEBF9] bg-[#FCFBFD] p-4">
              <p className="text-xs font-semibold text-[#6B6488]">Sessions</p>
              <p className="mt-1 text-2xl font-extrabold text-[#5F35E2]">
                {totalSessions}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* ================================================================== */}
      {/* BOTTOM ACTION BAR (matches screenshot)                             */}
      {/* ================================================================== */}
      <div className="flex flex-col-reverse items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E5DFFA] bg-white px-5 py-2.5 text-sm font-bold text-[#221A44] shadow-[0_2px_10px_rgba(45,23,115,0.04)] transition-colors hover:bg-[#F6F3FE]"
        >
          <RotateCcw className="h-4 w-4 text-[#5F35E2]" aria-hidden="true" />
          Reset to Defaults
        </button>

        <div className="flex items-center justify-end gap-3">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#148A5A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {savedNotice}
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6C41F0] to-[#5228D4] px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(91,50,214,0.34)] transition-transform hover:scale-[1.01]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
