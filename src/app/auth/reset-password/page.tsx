"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { BotanicalAccent } from "@/components/ui/botanical-accent";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { resetPasswordRequestSchema } from "@/lib/validation/schemas";

type ResetValues = z.infer<typeof resetPasswordRequestSchema>;

export default function ResetPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordRequestSchema),
  });

  async function onSubmit(values: ResetValues) {
    setServerError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
      });
      if (error) {
        setServerError(error.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#F6F4FF] px-4 py-12">
      <BotanicalAccent className="pointer-events-none fixed bottom-0 left-0 h-80 w-56 opacity-85" />

      <div className="relative z-10 mx-auto w-full max-w-md">
        <Card className="rounded-[28px] p-8 sm:p-10">
          <div className="flex justify-center">
            <BrandMark href="/" />
          </div>

          <h1 className="mt-6 text-center text-3xl font-bold text-[#1E1740]">
            Reset password
          </h1>
          <p className="mt-1.5 text-center text-sm text-[#5C567A]">
            Enter the email linked to your Lingora account and we will send a reset
            link.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-[#DDD4F6] bg-[#EFEBF9] p-4 text-sm text-[#1E1740]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6B4CE6]" aria-hidden="true" />
                <p>
                  If an account exists for that email, a password reset link is on its
                  way.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              {serverError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-[#D94A4A]/30 bg-[#D94A4A]/8 p-3.5 text-sm text-[#9B2C2C]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              ) : null}

              <div>
                <label htmlFor="email" className="sr-only">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B4CE6]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    type="email"
                    {...register("email")}
                    className="w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] py-3 pl-11 pr-4 text-sm text-[#1E1740] placeholder:text-[#8E87AB]"
                    placeholder="Email address"
                  />
                </div>
                {errors.email ? (
                  <p className="mt-1.5 text-xs text-[#D94A4A]">{errors.email.message}</p>
                ) : null}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Sending link..." : "Send reset link"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#5C567A]">
            <Link href="/auth/sign-in" className="font-semibold text-[#6B4CE6] hover:underline">
              Back to log in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
