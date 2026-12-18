"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { BotanicalAccent } from "@/components/ui/botanical-accent";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { updatePasswordSchema } from "@/lib/validation/schemas";

type UpdatePasswordValues = z.infer<typeof updatePasswordSchema>;

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdatePasswordValues>({
    resolver: zodResolver(updatePasswordSchema),
  });

  async function onSubmit(values: UpdatePasswordValues) {
    setServerError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });
      if (error) {
        setServerError(error.message);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not update password."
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
            Choose a new password
          </h1>
          <p className="mt-1.5 text-center text-sm text-[#5C567A]">
            Set a strong password with at least 8 characters.
          </p>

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
              <label htmlFor="password" className="sr-only">
                New password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B4CE6]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type="password"
                  {...register("password")}
                  placeholder="New password (8+ characters)"
                  className="w-full rounded-2xl border border-[#E6E0F8] bg-[#FAF9FF] py-3 pl-11 pr-4 text-sm text-[#1E1740] placeholder:text-[#8E87AB]"
                />
              </div>
              {errors.password ? (
                <p className="mt-1.5 text-xs text-[#D94A4A]">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Saving password..." : "Save new password"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
