"use client";

import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { localProfilePrefsSchema } from "@/lib/validation/schemas";

interface UserAvatarContextValue {
  avatarDataUrl: string | null;
  setAvatarDataUrl: (url: string | null) => void;
  storageKey: string;
  initials: string;
  avatarColorClass: string;
}

const AVATAR_COLOR_PALETTES = [
  "from-[#653AE4] to-[#8C6FF7]",
  "from-[#2563EB] to-[#60A5FA]",
  "from-[#0D9488] to-[#2DD4BF]",
  "from-[#D97706] to-[#FBBF24]",
  "from-[#DB2777] to-[#F472B6]",
  "from-[#4F46E5] to-[#818CF8]",
  "from-[#0284C7] to-[#38BDF8]",
  "from-[#EA580C] to-[#FB923C]",
] as const;

export function getAvatarColorClass(seed?: string | null): string {
  const input = (seed ?? "").trim().toLowerCase();
  if (!input) return AVATAR_COLOR_PALETTES[0];
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLOR_PALETTES[hash % AVATAR_COLOR_PALETTES.length]!;
}

const UserAvatarContext = createContext<UserAvatarContextValue | null>(null);

export function getProfilePrefsStorageKey(accountEmail?: string | null): string {
  return `lingora_profile_prefs_${accountEmail || "preview"}`;
}

export function getUserInitials(name?: string | null): string {
  const cleaned = name?.trim() ?? "";
  if (!cleaned) return "L";
  return (
    cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "L"
  );
}

interface UserAvatarProviderProps {
  accountEmail?: string | null;
  preferredName?: string | null;
  children: React.ReactNode;
}

export function UserAvatarProvider({
  accountEmail,
  preferredName,
  children,
}: UserAvatarProviderProps) {
  const storageKey = getProfilePrefsStorageKey(accountEmail);
  const [avatarDataUrl, setAvatarDataUrlState] = useState<string | null>(null);

  const readFromStorage = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        setAvatarDataUrlState(null);
        return;
      }
      const parsed = localProfilePrefsSchema.safeParse(JSON.parse(raw));
      setAvatarDataUrlState(parsed.success ? parsed.data.avatarDataUrl : null);
    } catch {
      setAvatarDataUrlState(null);
    }
  }, [storageKey]);

  useEffect(() => {
    readFromStorage();
    function handleStorage(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) {
        readFromStorage();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [readFromStorage, storageKey]);

  const setAvatarDataUrl = useCallback((url: string | null) => {
    setAvatarDataUrlState(url);
  }, []);

  const value = useMemo<UserAvatarContextValue>(
    () => ({
      avatarDataUrl,
      setAvatarDataUrl,
      storageKey,
      initials: getUserInitials(preferredName),
      avatarColorClass: getAvatarColorClass(accountEmail || preferredName),
    }),
    [accountEmail, avatarDataUrl, preferredName, setAvatarDataUrl, storageKey]
  );

  return (
    <UserAvatarContext.Provider value={value}>
      {children}
    </UserAvatarContext.Provider>
  );
}

export function useUserAvatar(): UserAvatarContextValue {
  const ctx = useContext(UserAvatarContext);
  if (!ctx) {
    return {
      avatarDataUrl: null,
      setAvatarDataUrl: () => {},
      storageKey: getProfilePrefsStorageKey(),
      initials: "L",
      avatarColorClass: AVATAR_COLOR_PALETTES[0],
    };
  }
  return ctx;
}

interface UserAvatarBadgeProps {
  sizeClass?: string;
  textClass?: string;
  pxSize?: number;
  fallbackSrc?: string;
  fallbackText?: string;
  showStatusDot?: boolean;
  className?: string;
  alt?: string;
}

export function UserAvatarBadge({
  sizeClass = "h-10 w-10",
  textClass = "text-sm",
  pxSize = 40,
  fallbackSrc,
  fallbackText,
  showStatusDot = false,
  className = "",
  alt = "Your profile picture",
}: UserAvatarBadgeProps) {
  const { avatarDataUrl, initials, avatarColorClass } = useUserAvatar();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarDataUrl, fallbackSrc]);

  const src = avatarDataUrl || fallbackSrc || null;
  const label = fallbackText || initials || "L";

  return (
    <span className={`relative inline-flex shrink-0 ${sizeClass} ${className}`}>
      {src && !imgError ? (
        <span className="relative block h-full w-full overflow-hidden rounded-full border border-[#E6DFFB] bg-[#EFEBF9]">
          <Image
            src={src}
            alt={alt}
            fill
            sizes={`${pxSize}px`}
            unoptimized={src.startsWith("data:")}
            onError={() => setImgError(true)}
            className="object-cover object-top"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${avatarColorClass} ${textClass} font-bold text-white shadow-xs`}
        >
          {label}
        </span>
      )}
      {showStatusDot ? (
        <span
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}
