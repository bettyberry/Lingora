"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { signUpSchema } from "@/lib/validation/schemas";

type SignUpValues = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
  });

  async function onSubmit(values: SignUpValues) {
    setServerError(null);
    try {
      const supabase = createBrowserSupabaseClient();

      // Create & confirm account server-side when configured so user goes straight to dashboard
      const serverRes = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const serverData = (await serverRes.json()) as {
        ok?: boolean;
        mode?: string;
        error?: string;
      };

      if (!serverRes.ok) {
        setServerError(serverData.error ?? "Could not create your account.");
        return;
      }

      if (serverData.mode === "admin-confirmed") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        });

        if (signInErr) {
          setServerError(signInErr.message);
          return;
        }

        router.push("/dashboard");
        router.refresh();
        return;
      }

      // Fallback to standard client signUp when service role key is absent
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          data: {
            preferred_name: values.preferredName,
          },
        },
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setServerError(
        "Your account was created, but Supabase requires email confirmation. Disable 'Confirm email' in Supabase Authentication → Providers → Email to enter the dashboard immediately."
      );
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : "Authentication is not configured yet. Check Supabase environment variables."
      );
    }
  }

  return (
    <AuthSplitShell
      mode="sign-up"
      title="Create your space 👋"
      subtitle="Practise calmly at your own pace"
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
          <label htmlFor="preferredName" className="sr-only">
            Preferred name
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#221A44]"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="preferredName"
              type="text"
              autoComplete="given-name"
              {...register("preferredName")}
              className="w-full rounded-full border border-[#E3DAF7] bg-white py-2.5 pl-10 pr-4 text-[13.5px] text-[#1D1542] shadow-[0_1px_3px_rgba(107,76,230,0.03)] placeholder:text-[#6B6488] focus:border-[#653AE4] focus:outline-none"
              placeholder="Preferred name"
            />
          </div>
          {errors.preferredName ? (
            <p className="mt-1 pl-3 text-xs text-[#D94A4A]">
              {errors.preferredName.message}
            </p>
          ) : null}
        </div>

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
            <p className="mt-1 pl-3 text-xs text-[#D94A4A]">
              {errors.email.message}
            </p>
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
              autoComplete="new-password"
              {...register("password")}
              className="w-full rounded-full border border-[#E3DAF7] bg-white py-2.5 pl-10 pr-10 text-[13.5px] text-[#1D1542] shadow-[0_1px_3px_rgba(107,76,230,0.03)] placeholder:text-[#6B6488] focus:border-[#653AE4] focus:outline-none"
              placeholder="Password (8+ characters)"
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

        <div className="pt-0.5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#653AE4] via-[#6B42E8] to-[#784CEE] px-6 py-2.5 text-[14px] font-bold text-white shadow-[0_8px_20px_rgba(101,58,228,0.3)] transition-all duration-150 hover:from-[#5A32D6] hover:to-[#6A3EE4] disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSubmitting ? "Creating account..." : "Get Started Free"}
            <ArrowRight className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
          </button>
        </div>
      </form>

      <p className="mt-3.5 text-center text-[12.5px] text-[#352E54]">
        Already have an account?{" "}
        <Link
          href="/auth/sign-in"
          className="font-semibold text-[#5E35DA] hover:underline"
        >
          Log in
        </Link>
      </p>
    </AuthSplitShell>
  );
}
