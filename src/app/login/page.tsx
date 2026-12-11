"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Compass,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  Swords,
  User as UserIcon,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthProvider";

function translateAuthError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Неверный адрес электронной почты или пароль.";
  }
  if (lower.includes("email not confirmed")) {
    return "Электронная почта ещё не подтверждена. Проверьте входящие письма.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "Пользователь с такой электронной почтой уже зарегистрирован.";
  }
  if (lower.includes("password should be at least")) {
    return "Пароль должен содержать не менее 6 символов.";
  }
  if (lower.includes("invalid format") || lower.includes("unable to validate email")) {
    return "Указан некорректный формат электронной почты.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Слишком много попыток. Пожалуйста, подождите немного и повторите снова.";
  }
  return "Не удалось выполнить вход или регистрацию. Проверьте введённые данные и попробуйте снова.";
}

export default function LoginPage() {
  const router = useRouter();
  const { user, profile, isDM, signOut } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "register" && !username.trim()) {
      setError("Пожалуйста, укажите никнейм для вашего профиля игрока.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw new Error(signInError.message);
        router.push("/");
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: username.trim(),
            },
          },
        });
        if (signUpError) throw new Error(signUpError.message);

        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setNotice(
            "Ваша клятва занесена в летопись! Проверьте почтовый ящик для подтверждения аккаунта, после чего войдите в систему."
          );
          setMode("login");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? translateAuthError(err.message)
          : "Произошла ошибка авторизации."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (user && profile) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12">
        <div className="gothic-card w-full rounded-2xl p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#d4af37]/15 text-[#d4af37]">
            <Swords className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#d4af37]">
              {isDM ? "Мастер Игры" : "Игрок кампании"}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#f4ede0]">
              Добро пожаловать, {profile.username}
            </h1>
            <p className="mt-1 text-xs text-[#9a9080]">{user.email}</p>
          </div>
          <div className="gothic-divider" />
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#e8c967] hover:bg-[#d4af37]/20"
            >
              <Shield className="h-4 w-4" />
              <span>Герои</span>
            </Link>
            <Link
              href="/map"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#13161d] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#e8e0cf] hover:border-[#d4af37]/40"
            >
              <Compass className="h-4 w-4" />
              <span>Карта мира</span>
            </Link>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full rounded-lg border border-red-900/60 bg-red-950/30 py-2 text-xs font-semibold uppercase tracking-wider text-red-300 hover:bg-red-950/50 cursor-pointer"
          >
            Выйти
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center justify-center px-4 py-12">
      <div className="gothic-card w-full overflow-hidden rounded-2xl border-[#d4af37]/30">
        {/* Top Crest Header */}
        <div className="border-b border-[#d4af37]/20 bg-gradient-to-b from-[#1e222d] to-[#161922] px-7 py-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#0f1115] text-[#d4af37] shadow-[0_0_22px_rgba(212,175,55,0.2)]">
            <Swords className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-wide text-[#f4ede0]">
            {mode === "login" ? "Вход в Кодекс" : "Принести Клятву"}
          </h1>
          <p className="mt-1 text-xs text-[#9a9080]">
            {mode === "login"
              ? "Войдите в аккаунт, чтобы управлять своим героем и летописью."
              : "Создайте учётную запись игрока, чтобы присоединиться к кампании."}
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-[#d4af37]/15 bg-[#12151c]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-3 text-xs font-bold uppercase tracking-widest transition cursor-pointer ${
              mode === "login"
                ? "border-b-2 border-[#d4af37] bg-[#181b22] text-[#e8c967]"
                : "text-[#8d8578] hover:text-[#e8e0cf]"
            }`}
          >
            Вход
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-3 text-xs font-bold uppercase tracking-widest transition cursor-pointer ${
              mode === "register"
                ? "border-b-2 border-[#d4af37] bg-[#181b22] text-[#e8c967]"
                : "text-[#8d8578] hover:text-[#e8e0cf]"
            }`}
          >
            Регистрация
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-3 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {mode === "register" && (
            <div>
              <label
                htmlFor="nickname"
                className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5"
              >
                Никнейм
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7d7568]" />
                <input
                  id="nickname"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="например, АльдрикОтважный"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] py-2.5 pl-9 pr-3 text-sm text-[#e8e0cf] placeholder-[#686157] focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5"
            >
              Электронная почта
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7d7568]" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="strannik@predel.ru"
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] py-2.5 pl-9 pr-3 text-sm text-[#e8e0cf] placeholder-[#686157] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#c5bdb0] mb-1.5"
            >
              Пароль
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7d7568]" />
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                className="w-full rounded-lg border border-slate-700/80 bg-[#0f1115] py-2.5 pl-9 pr-3 text-sm text-[#e8e0cf] placeholder-[#686157] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#d4af37] to-[#b08d26] py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0f1115] shadow-[0_0_24px_rgba(212,175,55,0.22)] transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{mode === "login" ? "Войти" : "Зарегистрироваться"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
