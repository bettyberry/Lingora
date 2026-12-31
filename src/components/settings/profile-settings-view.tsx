"use client";

import {
  AudioLines,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Globe,
  RotateCcw,
  Volume2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PrivacySettingsForm } from "@/components/settings/privacy-settings-form";
import {
  getAvatarColorClass,
  useUserAvatar,
} from "@/components/providers/user-avatar-provider";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatLevelLabel,
  SUPPORTED_LANGUAGES,
} from "@/lib/constants/catalog";
import { localProfilePrefsSchema } from "@/lib/validation/schemas";
import type {
  LearningGoal,
  LearningStyle,
  ProficiencyLevel,
} from "@/types/domain";

interface ProfileSettingsViewProps {
  initialName: string;
  initialRetentionDays: 7 | 30 | 90 | 365;
  initialExplanationLang: "am" | "en";
  initialTargetLang: string;
  initialLevel: ProficiencyLevel;
  initialStyle: LearningStyle;
  initialGoals: LearningGoal[];
  accountEmail: string;
  aiProviderLabel: string;
  aiModel: string;
  isExternalCloudAi: boolean;
  previewMode?: boolean;
}

interface LocalPreferences {
  dailyGoalMinutes: number;
  notificationsEnabled: boolean;
  soundEffectsEnabled: boolean;
  voicePracticeEnabled: boolean;
  avatarDataUrl: string | null;
}

const DAILY_GOAL_OPTIONS = [5, 10, 15, 20, 30] as const;

const DEFAULT_LOCAL_PREFS: LocalPreferences = {
  dailyGoalMinutes: 10,
  notificationsEnabled: true,
  soundEffectsEnabled: true,
  voicePracticeEnabled: true,
  avatarDataUrl: null,
};

function UkFlagIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 60"
      className={`shrink-0 overflow-hidden rounded-full ${className}`}
      aria-hidden="true"
    >
      <rect width="60" height="60" fill="#012169" />
      <path d="M0,0 L60,60 M60,0 L0,60" stroke="#FFFFFF" strokeWidth="12" />
      <path d="M0,0 L60,60 M60,0 L0,60" stroke="#C8102E" strokeWidth="6" />
      <path d="M30,0 V60 M0,30 H60" stroke="#FFFFFF" strokeWidth="18" />
      <path d="M30,0 V60 M0,30 H60" stroke="#C8102E" strokeWidth="10" />
    </svg>
  );
}

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

function ToggleSwitch({ id, checked, onChange, label }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B4CE6] ${
        checked
          ? "bg-gradient-to-r from-[#653AE4] to-[#8C64F7]"
          : "bg-[#DFD9EF]"
      }`}
    >
      <span
        className={`h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(30,23,64,0.2)] transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function ProfileSettingsView({
  initialName,
  initialRetentionDays,
  initialExplanationLang,
  initialTargetLang,
  initialLevel,
  initialStyle,
  initialGoals,
  accountEmail,
  aiProviderLabel,
  aiModel,
  isExternalCloudAi,
  previewMode = false,
}: ProfileSettingsViewProps) {
  const { setAvatarDataUrl } = useUserAvatar();
  const storageKey = `lingora_profile_prefs_${accountEmail || "preview"}`;

  const [displayName, setDisplayName] = useState(initialName);
  const [displayLevel, setDisplayLevel] =
    useState<ProficiencyLevel>(initialLevel);
  const [targetLang, setTargetLang] = useState(initialTargetLang || "en");

  const [localPrefs, setLocalPrefs] =
    useState<LocalPreferences>(DEFAULT_LOCAL_PREFS);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const [targetOpen, setTargetOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const targetMenuRef = useRef<HTMLDivElement>(null);
  const goalMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDisplayName(initialName);
    setDisplayLevel(initialLevel);
  }, [initialName, initialLevel]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = localProfilePrefsSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return;
      setLocalPrefs(parsed.data);
    } catch {
      // Ignore invalid localStorage data
    }
  }, [storageKey]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        targetMenuRef.current &&
        !targetMenuRef.current.contains(event.target as Node)
      ) {
        setTargetOpen(false);
      }
      if (
        goalMenuRef.current &&
        !goalMenuRef.current.contains(event.target as Node)
      ) {
        setGoalOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setTargetOpen(false);
        setGoalOpen(false);
        setEditOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      if (savedTimerRef.current) {
        clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  function flashSavedIndicator() {
    setJustSaved(true);
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = setTimeout(() => setJustSaved(false), 2000);
  }

  function updateLocalPrefs(patch: Partial<LocalPreferences>) {
    setLocalPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    if ("avatarDataUrl" in patch) {
      setAvatarDataUrl(patch.avatarDataUrl ?? null);
    }
    flashSavedIndicator();
  }

  function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const rawDataUrl = reader.result;
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxSize = 320;
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const compressed = canvas.toDataURL("image/jpeg", 0.86);
            setAvatarLoadError(false);
            updateLocalPrefs({ avatarDataUrl: compressed });
            return;
          }
        } catch {
          // Fall back to original data URL if canvas fails
        }
        setAvatarLoadError(false);
        updateLocalPrefs({ avatarDataUrl: rawDataUrl });
      };
      img.onerror = () => {
        setAvatarLoadError(false);
        updateLocalPrefs({ avatarDataUrl: rawDataUrl });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  }

  const resolvedName = displayName.trim() || "friend";
  const levelSubtitle = `${formatLevelLabel(displayLevel)} Learner`;
  const initials = resolvedName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

  const avatarSrc = localPrefs.avatarDataUrl;
  const avatarColorClass = getAvatarColorClass(accountEmail || resolvedName);
  const activeLanguage =
    SUPPORTED_LANGUAGES.find((l) => l.code === targetLang) ??
    SUPPORTED_LANGUAGES[0]!;

  const targetOptions = SUPPORTED_LANGUAGES.filter(
    (lang) =>
      lang.isLearningEnabled ||
      ["ko", "zh", "ja", "fr", "de", "es"].includes(lang.code)
  );

  function renderAvatar(sizeClass: string, textClass: string, pxSize = 96) {
    if (avatarSrc && !avatarLoadError) {
      return (
        <span className={`relative block ${sizeClass} shrink-0 overflow-hidden rounded-full`}>
          <Image
            src={avatarSrc}
            alt={`${resolvedName} profile picture`}
            fill
            sizes={`${pxSize}px`}
            unoptimized={avatarSrc.startsWith("data:")}
            onError={() => setAvatarLoadError(true)}
            className="object-cover object-top"
          />
        </span>
      );
    }

    return (
      <span
        aria-hidden="true"
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatarColorClass} ${textClass} font-bold text-white`}
      >
        {initials || "L"}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Page Header matching Dashboard */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E1740] sm:text-[28px]">
            Profile Settings
          </h1>
          <p className="mt-0.5 text-sm text-[#5C567A]">
            Manage your learning profile, daily goal, and practice preferences.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {justSaved ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEBF9] px-3 py-1 text-xs font-semibold text-[#432C9E]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
              Saved
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Open edit profile dialog"
            className="relative cursor-pointer rounded-full shadow-xs transition-transform hover:scale-105"
          >
            {renderAvatar("h-10 w-10", "text-sm", 40)}
            <span
              className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Profile Summary Card */}
      <Card className="p-6 sm:p-7">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <div className="relative shrink-0 rounded-full border-4 border-[#F3EFFF] bg-[#FAF9FF] shadow-[0_6px_20px_rgba(107,76,230,0.10)]">
              {renderAvatar("h-20 w-20 sm:h-24 sm:w-24", "text-2xl", 96)}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload profile photo"
                aria-label="Upload profile photo"
                className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#653AE4] text-white shadow-sm transition-transform hover:scale-105 hover:bg-[#542CD1]"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-xl font-extrabold tracking-tight text-[#1E1740] sm:text-2xl">
                {resolvedName}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#EFEBF9] px-3 py-0.5 text-xs font-bold text-[#432C9E]">
                  {levelSubtitle}
                </span>
                {accountEmail ? (
                  <span className="truncate text-xs text-[#5C567A]">
                    {accountEmail}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className={buttonClasses("outline", "md", "w-full shrink-0 sm:w-auto")}
          >
            Edit Profile
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarUpload}
          className="hidden"
        />
      </Card>

      {/* Main 2-Column Preferences Grid matching Dashboard & Progress */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Learning Preferences */}
        <Card className="p-6 lg:col-span-6">
          <div>
            <h2 className="text-base font-extrabold text-[#1E1740]">
              Learning Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#5C567A]">
              Choose your target language and daily speaking goal.
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {/* Target Language Dropdown */}
            <div ref={targetMenuRef} className="relative">
              <label
                htmlFor="target-language-btn"
                className="mb-1.5 block text-sm font-semibold text-[#1E1740]"
              >
                Target Language
              </label>
              <button
                id="target-language-btn"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={targetOpen}
                onClick={() => {
                  setTargetOpen((open) => !open);
                  setGoalOpen(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-4 py-3 text-left transition-colors hover:border-[#CFC3F5] hover:bg-white"
              >
                <span className="flex items-center gap-2.5">
                  {activeLanguage.code === "en" ? (
                    <UkFlagIcon className="h-5 w-5" />
                  ) : (
                    <Globe
                      className="h-5 w-5 text-[#653AE4]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm font-bold text-[#1E1740]">
                    {activeLanguage.name}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#432C9E] transition-transform duration-150 ${
                    targetOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {targetOpen ? (
                <ul
                  role="listbox"
                  aria-label="Target Language options"
                  className="absolute left-0 right-0 z-20 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-[#E6E0F8] bg-white p-1.5 shadow-[0_12px_32px_rgba(30,23,64,0.12)]"
                >
                  {targetOptions.map((lang) => {
                    const selected = lang.code === targetLang;
                    return (
                      <li key={lang.code} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          disabled={!lang.isLearningEnabled}
                          onClick={() => {
                            setTargetLang(lang.code);
                            setTargetOpen(false);
                            flashSavedIndicator();
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                            lang.isLearningEnabled
                              ? selected
                                ? "cursor-pointer bg-[#EFEBF9] font-bold text-[#432C9E]"
                                : "cursor-pointer text-[#1E1740] hover:bg-[#FAF9FF]"
                              : "cursor-not-allowed text-[#9B95B4]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            {lang.code === "en" ? (
                              <UkFlagIcon className="h-4 w-4" />
                            ) : (
                              <Globe
                                className="h-4 w-4 text-[#9B95B4]"
                                aria-hidden="true"
                              />
                            )}
                            <span>{lang.name}</span>
                            {!lang.isLearningEnabled ? (
                              <span className="rounded-full bg-[#F4F1FC] px-2 py-0.5 text-[10px] font-semibold text-[#7A7299]">
                                Coming soon
                              </span>
                            ) : null}
                          </span>
                          {selected ? (
                            <Check
                              className="h-4 w-4 text-[#653AE4]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            {/* Daily Goal Dropdown */}
            <div ref={goalMenuRef} className="relative">
              <label
                htmlFor="daily-goal-btn"
                className="mb-1.5 block text-sm font-semibold text-[#1E1740]"
              >
                Daily Goal
              </label>
              <button
                id="daily-goal-btn"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={goalOpen}
                onClick={() => {
                  setGoalOpen((open) => !open);
                  setTargetOpen(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] px-4 py-3 text-left transition-colors hover:border-[#CFC3F5] hover:bg-white"
              >
                <span className="text-sm font-bold text-[#1E1740]">
                  {localPrefs.dailyGoalMinutes} min
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#432C9E] transition-transform duration-150 ${
                    goalOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {goalOpen ? (
                <ul
                  role="listbox"
                  aria-label="Daily Goal options"
                  className="absolute left-0 right-0 z-20 mt-2 rounded-2xl border border-[#E6E0F8] bg-white p-1.5 shadow-[0_12px_32px_rgba(30,23,64,0.12)]"
                >
                  {DAILY_GOAL_OPTIONS.map((minutes) => {
                    const selected = localPrefs.dailyGoalMinutes === minutes;
                    return (
                      <li key={minutes} role="option" aria-selected={selected}>
                        <button
                          type="button"
                          onClick={() => {
                            updateLocalPrefs({ dailyGoalMinutes: minutes });
                            setGoalOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2 text-sm transition-colors ${
                            selected
                              ? "bg-[#EFEBF9] font-bold text-[#432C9E]"
                              : "text-[#1E1740] hover:bg-[#FAF9FF]"
                          }`}
                        >
                          <span>{minutes} min</span>
                          {selected ? (
                            <Check
                              className="h-4 w-4 text-[#653AE4]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>
        </Card>

        {/* Right Column: Practice Controls Toggles */}
        <Card className="p-6 lg:col-span-6">
          <div>
            <h2 className="text-base font-extrabold text-[#1E1740]">
              Practice Controls
            </h2>
            <p className="mt-0.5 text-xs text-[#5C567A]">
              Customize reminders, sound feedback, and voice mode defaults.
            </p>
          </div>

          <div className="mt-4 divide-y divide-[#F1ECFA]">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <label
                htmlFor="toggle-notifications"
                className="flex cursor-pointer items-center gap-3 text-sm font-bold text-[#1E1740]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF4D6] text-[#F59E0B]">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Notifications</span>
              </label>
              <ToggleSwitch
                id="toggle-notifications"
                checked={localPrefs.notificationsEnabled}
                onChange={(next) =>
                  updateLocalPrefs({ notificationsEnabled: next })
                }
                label="Toggle Notifications"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <label
                htmlFor="toggle-sound-effects"
                className="flex cursor-pointer items-center gap-3 text-sm font-bold text-[#1E1740]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E3F5FD] text-[#0EA5E9]">
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Sound Effects</span>
              </label>
              <ToggleSwitch
                id="toggle-sound-effects"
                checked={localPrefs.soundEffectsEnabled}
                onChange={(next) =>
                  updateLocalPrefs({ soundEffectsEnabled: next })
                }
                label="Toggle Sound Effects"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <label
                htmlFor="toggle-voice-practice"
                className="flex cursor-pointer items-center gap-3 text-sm font-bold text-[#1E1740]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEBF9] text-[#653AE4]">
                  <AudioLines className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Voice Practice</span>
              </label>
              <ToggleSwitch
                id="toggle-voice-practice"
                checked={localPrefs.voicePracticeEnabled}
                onChange={(next) =>
                  updateLocalPrefs({ voicePracticeEnabled: next })
                }
                label="Toggle Voice Practice"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Edit Profile & Privacy Modal */}
      {editOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1740]/45 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditOpen(false);
            }
          }}
        >
          <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[28px] border border-[#E6E0F8] bg-[#F6F4FF] p-4 shadow-[0_24px_64px_rgba(30,23,64,0.28)] sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2
                  id="edit-profile-modal-title"
                  className="text-xl font-extrabold text-[#1E1740]"
                >
                  Edit Profile &amp; Privacy
                </h2>
                <p className="text-xs text-[#5C567A]">
                  Update your avatar, learning preferences, language tracks, and
                  account privacy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile dialog"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DCD4F4] bg-white text-[#432C9E] transition-colors hover:bg-[#EFEBF9]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Profile Photo Picker */}
            <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <div className="rounded-full border-2 border-[#EFEBF9]">
                  {renderAvatar("h-16 w-16", "text-lg", 64)}
                </div>
                <div>
                  <p className="text-sm font-bold text-[#1E1740]">
                    Profile Photo
                  </p>
                  <p className="text-xs text-[#5C567A]">
                    Saved locally on this device.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={buttonClasses("outline", "sm")}
                >
                  <Camera className="h-3.5 w-3.5 text-[#653AE4]" aria-hidden="true" />
                  {localPrefs.avatarDataUrl ? "Change photo" : "Upload photo"}
                </button>
                {localPrefs.avatarDataUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarLoadError(false);
                      updateLocalPrefs({ avatarDataUrl: null });
                    }}
                    className={buttonClasses("ghost", "sm")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                ) : null}
              </div>
            </Card>

            <PrivacySettingsForm
              initialName={resolvedName}
              initialRetentionDays={initialRetentionDays}
              initialExplanationLang={initialExplanationLang}
              initialTargetLang={targetLang}
              initialLevel={displayLevel}
              initialStyle={initialStyle}
              initialGoals={initialGoals}
              accountEmail={accountEmail}
              aiProviderLabel={aiProviderLabel}
              aiModel={aiModel}
              isExternalCloudAi={isExternalCloudAi}
              previewMode={previewMode}
              onSaved={(updated) => {
                setDisplayName(updated.preferredName.trim() || resolvedName);
                setDisplayLevel(updated.proficiencyLevel);
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
