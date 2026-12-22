"use client";

/* eslint-disable react-hooks/incompatible-library */
import { useState } from "react";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthCard } from "./AuthCard";
import { AuthHeader } from "./AuthHeader";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";

const resetPasswordSchema = z
  .object({
    password: z
      .string({ message: "Parol kiriting" })
      .min(8, "Parol kamida 8 ta belgidan iborat bo‘lsin"),
    confirmPassword: z
      .string({ message: "Parolni qayta kiriting" })
      .min(1, "Parolni qayta kiriting"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Parollar mos kelmadi",
    path: ["confirmPassword"],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

type ResetPasswordFormProps = {
  onSubmit: (data: { password: string }) => Promise<{ error?: string } | void>;
  onSuccess?: () => void;
};

export function ResetPasswordForm({ onSubmit, onSuccess }: ResetPasswordFormProps) {
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const password = watch("password", "");

  const handleFormSubmit = async (data: ResetPasswordFormData) => {
    setLoading(true);
    setServerError(null);

    try {
      const result = await onSubmit({ password: data.password });

      if (result?.error) {
        setServerError(result.error);
      } else {
        setSuccess(true);
        onSuccess?.();
      }
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Xatolik yuz berdi. Qaytadan urinib ko‘ring."
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthCard>
        <AuthHeader title="Parol yangilandi" subtitle="Parolingiz muvaffaqiyatli tiklandi" />
        <div className="mt-8 space-y-6">
          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Endi yangi parolingiz bilan kirishingiz mumkin.
          </div>
          <a
            href="/login"
            className="block w-full rounded-full bg-cyan-400 px-6 py-3 text-center text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            Kirish
          </a>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <AuthHeader title="Yangi parol o‘rnating" subtitle="Quyida yangi parolni kiriting" />
      <form onSubmit={handleSubmit(handleFormSubmit)} className="mt-8 space-y-6">
        {serverError ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200"
          >
            {serverError}
          </motion.div>
        ) : null}
        <PasswordInput
          id="password"
          label="Yangi parol"
          value={watch("password", "")}
          onChange={(value) => {
            setValue("password", value, { shouldValidate: true });
          }}
          error={errors.password?.message}
          placeholder="Kuchli parol yarating"
          autoComplete="new-password"
        />
        <PasswordStrength password={password} />
        <PasswordInput
          id="confirmPassword"
          label="Yangi parolni tasdiqlang"
          value={watch("confirmPassword", "")}
          onChange={(value) => {
            setValue("confirmPassword", value, { shouldValidate: true });
          }}
          error={errors.confirmPassword?.message}
          placeholder="Yangi parolni qayta kiriting"
          autoComplete="new-password"
        />
        <motion.button
          type="submit"
          disabled={loading}
          className="premium-button w-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/50 transition-all hover:scale-105 hover:shadow-xl hover:shadow-cyan-500/60 disabled:cursor-not-allowed disabled:opacity-70"
          whileTap={{ scale: 0.98 }}
        >
          {loading ? "Saqlanmoqda..." : "Parolni saqlash"}
        </motion.button>
      </form>
    </AuthCard>
  );
}
