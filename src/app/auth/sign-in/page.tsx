"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { signInSchema } from "@/lib/validation/schemas";

type SignInValues = z.infer<typeof signInSchema>;

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.03v3.14C3.04 21.14 7.22 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.03A7.2 7.2 0 0 1 4.65 12c0-.7.13-1.39.38-2.03V6.83H1.03A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.03 5.17l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.5-3.5C18.07 1.19 15.3 0 12 0 7.22 0 3.04 2.86 1.03 6.83l4 3.14c.98-2.95 3.73-5.22 6.97-5.22Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="h-[18px] w-[18px] fill-[#000000]" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const callbackError = searchParams.get("error");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | null>(null);
  const [serverError, setServerError] = useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "That verification or reset link could not be completed. Please sign in or request a new link."
      : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
  });

  async function onSubmit(values: SignInValues) {
    setServerError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Authentication is not configured yet. Check Supabase environment variables."
      );
    }
  }

  async function handleOAuth(provider: "google" | "apple") {
    setServerError(null);
    setOauthLoading(provider);
    try {
      const supabase = createBrowserSupabaseClient();
      const safeNext = nextPath.startsWith("/") ? nextPath : "/dashboard";
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            safeNext
          )}`,
        },
      });
      if (error) {
        setServerError(error.message);
      }
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "OAuth sign-in requires Supabase configuration."
      );
    } finally {
      setOauthLoading(null);
    }
  }

  return (
    <AuthSplitShell
      mode="sign-in"
      title="Welcome back! "
      subtitle="Continue your language learning journey"
    >
      {serverError ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#D94A4A]/30 bg-[#D94A4A]/8 p-3.5 text-xs text-[#9B2C2C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-2.5" noValidate>
        <div>
          <label htmlFor="email" className="sr-only">
            Email address
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#221A44]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
              className="w-full rounded-full border border-[#E3DAF7] bg-white py-2.5 pl-10 pr-4 text-[13.5px] text-[#1D1542] shadow-[0_1px_3px_rgba(107,76,230,0.03)] placeholder:text-[#6B6488] focus:border-[#653AE4] focus:outline-none"
              placeholder="Email address"
            />
          </div>
          {errors.email ? (
            <p className="mt-1 pl-3 text-xs text-[#D94A4A]">{errors.email.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="password" className="sr-only">
            Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#221A44]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              {...register("password")}
              className="w-full rounded-full border border-[#E3DAF7] bg-white py-2.5 pl-10 pr-10 text-[13.5px] text-[#1D1542] shadow-[0_1px_3px_rgba(107,76,230,0.03)] placeholder:text-[#6B6488] focus:border-[#653AE4] focus:outline-none"
              placeholder="Password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#221A44] hover:text-[#5E35DA]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p className="mt-1 pl-3 text-xs text-[#D94A4A]">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-between px-1 pt-0.5 text-[12.5px]">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[#241C47] select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="peer sr-only"
            />
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-[4px] border-[1.5px] transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-[#6B4CE6] peer-focus-visible:outline-offset-2 ${
                rememberMe
                  ? "border-[#653AE4] bg-[#653AE4] text-white"
                  : "border-[#352D58] bg-white text-transparent"
              }`}
              aria-hidden="true"
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className="font-medium">Remember me</span>
          </label>

          <Link
            href="/auth/reset-password"
            className="font-semibold text-[#5E35DA] underline underline-offset-2 hover:text-[#4B26B8]"
          >
            Forgot password?
          </Link>
        </div>

        <div className="pt-0.5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#653AE4] via-[#6B42E8] to-[#784CEE] px-6 py-2.5 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(101,58,228,0.3)] transition-all duration-150 hover:from-[#5A32D6] hover:to-[#6A3EE4] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSubmitting ? "Logging in..." : "Log in"}
            <ArrowRight className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
          </button>
        </div>
      </form>

      <div className="my-3 flex items-center gap-3 text-[12.5px] font-medium text-[#2D2552]">
        <div className="h-px flex-1 bg-[#E9E2F8]" />
        <span>or</span>
        <div className="h-px flex-1 bg-[#E9E2F8]" />
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={() => handleOAuth("google")}
          disabled={oauthLoading !== null}
          className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#E3DAF7] bg-white py-2 text-[13.5px] font-semibold text-[#1D1542] shadow-[0_2px_6px_rgba(107,76,230,0.04)] transition-colors hover:bg-[#FAF8FF] disabled:opacity-60"
        >
          <GoogleIcon />
          {oauthLoading === "google" ? "Connecting..." : "Continue with Google"}
        </button>

        <button
          type="button"
          onClick={() => handleOAuth("apple")}
          disabled={oauthLoading !== null}
          className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#E3DAF7] bg-white py-2 text-[13.5px] font-semibold text-[#1D1542] shadow-[0_2px_6px_rgba(107,76,230,0.04)] transition-colors hover:bg-[#FAF8FF] disabled:opacity-60"
        >
          <AppleIcon />
          {oauthLoading === "apple" ? "Connecting..." : "Continue with Apple"}
        </button>
      </div>

      <p className="mt-3.5 text-center text-[12.5px] text-[#352E54]">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/sign-up"
          className="font-semibold text-[#5E35DA] hover:underline"
        >
          Sign up
        </Link>
      </p>
    </AuthSplitShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#EFE8FE]" />}>
      <SignInForm />
    </Suspense>
  );
}
