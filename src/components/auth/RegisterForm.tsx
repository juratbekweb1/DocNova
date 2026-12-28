"use client";

/* eslint-disable react-hooks/incompatible-library */
import { useState } from "react";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthCard } from "./AuthCard";
import { AuthHeader } from "./AuthHeader";
import { AuthFooter } from "./AuthFooter";
import { GoogleButton } from "./GoogleButton";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrength } from "./PasswordStrength";

const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(2, "Ism kamida 2 ta belgidan iborat bo‘lsin")
      .max(50, "Ism 50 ta belgidan oshmasin"),
    lastName: z
      .string()
      .min(2, "Familiya kamida 2 ta belgidan iborat bo‘lsin")
      .max(50, "Familiya 50 ta belgidan oshmasin"),
    email: z.string().email("To‘g‘ri email manzil kiriting"),
    phone: z
      .string()
      .regex(
        /^\+998 \d{2} \d{3} \d{2} \d{2}$/,
        "Telefon raqamni to‘liq kiriting: +998 90 123 45 67"
      ),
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

type RegisterFormData = z.infer<typeof registerSchema>;

type RegisterFormProps = {
  onSubmit: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void> | void;
  /** Left out when signing up with Google would lose something, e.g. an invitation bonus. */
  onGoogle?: () => void;
};

export function RegisterForm({ onSubmit, onGoogle }: RegisterFormProps) {
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const password = watch("password", "");

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, "");
    if (!val.startsWith("998")) {
      val = "998" + val.replace(/^998/, "");
    }
    let formatted = "+998 ";
    if (val.length > 3) {
      formatted += val.substring(3, 5);
    }
    if (val.length > 5) {
      formatted += " " + val.substring(5, 8);
    }
    if (val.length > 8) {
      formatted += " " + val.substring(8, 10);
    }
    if (val.length > 10) {
      formatted += " " + val.substring(10, 12);
    }
    setValue("phone", formatted, { shouldValidate: true });
  };

  const handleFormSubmit = async (data: RegisterFormData) => {
    setLoading(true);
    setServerError(null);

    try {
      await onSubmit({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
      });
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Xatolik yuz berdi. Qaytadan urinib ko‘ring."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard>
      <AuthHeader
        title="Hisob yaratish"
        subtitle="Kurs ishi, referat va diplom ishlarini daqiqalarda tayyorlang"
      />
      {onGoogle ? (
        <div className="mt-8">
          <GoogleButton label="Google orqali davom etish" onClick={onGoogle} />
          <p className="text-foreground-secondary mt-3 text-center text-xs leading-relaxed">
            Avval Google orqali kirganmisiz? Shu tugmani bosing — qaytadan ro‘yxatdan o‘tish shart
            emas.
          </p>
          <div className="relative mt-6">
            <div className="absolute inset-0 flex items-center">
              <div className="border-hairline w-full border-t" />
            </div>
            <div className="text-foreground-secondary relative flex justify-center text-xs">
              <span className="bg-surface px-2">yoki email bilan</span>
            </div>
          </div>
        </div>
      ) : null}
      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        className={`space-y-6 ${onGoogle ? "mt-6" : "mt-8"}`}
      >
        {serverError ? (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200"
          >
            {serverError}
          </motion.div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="firstName"
              className="text-foreground-secondary block text-sm font-medium"
            >
              Ism
            </label>
            <input
              id="firstName"
              type="text"
              autoComplete="given-name"
              {...register("firstName")}
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={errors.firstName ? "firstName-error" : undefined}
              className={`bg-surface text-foreground placeholder:text-foreground-secondary/50 premium-input w-full rounded-xl border px-4 py-3 text-sm transition focus:ring-1 focus:outline-none ${
                errors.firstName
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400/40"
                  : "border-border focus:border-primary focus:ring-primary/40"
              }`}
              placeholder="Ism"
            />
            {errors.firstName ? (
              <p id="firstName-error" className="text-xs text-red-400">
                {errors.firstName.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="lastName"
              className="text-foreground-secondary block text-sm font-medium"
            >
              Familiya
            </label>
            <input
              id="lastName"
              type="text"
              autoComplete="family-name"
              {...register("lastName")}
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={errors.lastName ? "lastName-error" : undefined}
              className={`bg-surface text-foreground placeholder:text-foreground-secondary/50 premium-input w-full rounded-xl border px-4 py-3 text-sm transition focus:ring-1 focus:outline-none ${
                errors.lastName
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400/40"
                  : "border-border focus:border-primary focus:ring-primary/40"
              }`}
              placeholder="Familiya"
            />
            {errors.lastName ? (
              <p id="lastName-error" className="text-xs text-red-400">
                {errors.lastName.message}
              </p>
            ) : null}
          </div>
        </div>
        <div>
          <label htmlFor="email" className="text-foreground-secondary block text-sm font-medium">
            Email / Gmail <span className="text-red-400">*</span>
          </label>
          <div className="relative mt-1">
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={`bg-surface-elevated block w-full appearance-none rounded-xl border px-4 py-3 placeholder-slate-500 shadow-sm transition-all focus:ring-1 focus:outline-none sm:text-sm ${
                errors.email
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400/20"
                  : "border-slate-700 focus:border-cyan-400 focus:ring-cyan-400/20"
              }`}
              placeholder="example@gmail.com"
              {...register("email")}
            />
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="phone" className="text-foreground-secondary block text-sm font-medium">
            Telefon raqam <span className="text-red-400">*</span>
          </label>
          <div className="relative mt-1">
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              className={`bg-surface-elevated block w-full appearance-none rounded-xl border px-4 py-3 placeholder-slate-500 shadow-sm transition-all focus:ring-1 focus:outline-none sm:text-sm ${
                errors.phone
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400/20"
                  : "border-slate-700 focus:border-cyan-400 focus:ring-cyan-400/20"
              }`}
              placeholder="+998 90 123 45 67"
              {...register("phone")}
              onChange={(e) => {
                register("phone").onChange(e);
                handlePhoneChange(e);
              }}
            />
            {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone.message}</p>}
          </div>
        </div>
        <PasswordInput
          id="password"
          label="Parol"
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
          label="Parolni tasdiqlang"
          value={watch("confirmPassword", "")}
          onChange={(value) => {
            setValue("confirmPassword", value, { shouldValidate: true });
          }}
          error={errors.confirmPassword?.message}
          placeholder="Parolni qayta kiriting"
          autoComplete="new-password"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-primary text-foreground hover:bg-primary/90 shadow-primary/20 hover:shadow-primary/40 premium-button w-full rounded-full px-6 py-3 text-sm font-semibold shadow-lg transition-all hover:-translate-y-0.5 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Hisob yaratilmoqda..." : "Hisob yaratish"}
        </button>
      </form>
      <AuthFooter prompt="Hisobingiz bormi?" linkHref="/login" linkLabel="Kirish" />
    </AuthCard>
  );
}
