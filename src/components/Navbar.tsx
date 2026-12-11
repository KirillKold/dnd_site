"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Crown,
  LogIn,
  LogOut,
  Menu,
  Shield,
  Swords,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthProvider";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading, isDM, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    {
      href: "/",
      label: "Герои",
      icon: Shield,
      active: pathname === "/" || pathname.startsWith("/characters"),
    },
    {
      href: "/map",
      label: "Карта мира",
      icon: Compass,
      active: pathname.startsWith("/map"),
    },
  ];

  async function handleSignOut() {
    await signOut();
    setMobileOpen(false);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#d4af37]/20 bg-[#0f1115]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Crest */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#d4af37]/45 bg-gradient-to-br from-[#232734] to-[#13161d] text-[#d4af37] shadow-[0_0_16px_rgba(212,175,55,0.18)] transition group-hover:border-[#d4af37] group-hover:shadow-[0_0_22px_rgba(212,175,55,0.35)]">
            <Swords className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-base sm:text-lg font-bold tracking-[0.1em] text-[#e8e0cf] group-hover:text-[#d4af37] transition">
              ПЕПЕЛЬНЫЙ ПРЕДЕЛ
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#9a9080]">
              Кодекс кампании
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-2" aria-label="Основная навигация">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium tracking-wide transition ${
                  item.active
                    ? "border border-[#d4af37]/40 bg-[#d4af37]/12 text-[#e8c967] shadow-[inset_0_0_12px_rgba(212,175,55,0.1)]"
                    : "border border-transparent text-[#b8b0a0] hover:bg-[#181b22] hover:text-[#e8e0cf]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="font-display text-base font-semibold tracking-wider">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth / Profile */}
        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <div className="h-9 w-36 animate-pulse rounded-lg bg-[#181b22]" />
          ) : user && profile ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 rounded-lg border border-[#d4af37]/25 bg-[#181b22] px-3 py-1.5">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                    isDM
                      ? "border-[#d4af37]/70 bg-[#d4af37]/15 text-[#d4af37]"
                      : "border-slate-600/60 bg-slate-800/80 text-slate-300"
                  }`}
                >
                  {isDM ? <Crown className="h-3.5 w-3.5" /> : <UserIcon className="h-3.5 w-3.5" />}
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-xs font-semibold text-[#e8e0cf]">{profile.username}</span>
                  <span
                    className={`mt-0.5 text-[10px] font-semibold uppercase tracking-widest ${
                      isDM ? "text-[#d4af37]" : "text-[#9a9080]"
                    }`}
                  >
                    {isDM ? "Мастер Игры" : "Игрок"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#181b22] px-3 py-2 text-xs font-medium text-[#b8b0a0] transition hover:border-red-500/50 hover:text-red-300 cursor-pointer"
                title="Выйти из аккаунта"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Выйти</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37]/60 bg-gradient-to-b from-[#d4af37]/20 to-[#d4af37]/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-[#e8c967] transition hover:border-[#d4af37] hover:bg-[#d4af37]/25 shadow-[0_0_16px_rgba(212,175,55,0.12)]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Войти / Регистрация</span>
            </Link>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex md:hidden items-center justify-center rounded-lg border border-[#d4af37]/25 bg-[#181b22] p-2 text-[#e8e0cf] hover:border-[#d4af37]/60 cursor-pointer"
          aria-label="Открыть меню навигации"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#d4af37]/15 bg-[#13161d] px-4 py-4 space-y-3">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    item.active
                      ? "border border-[#d4af37]/40 bg-[#d4af37]/12 text-[#e8c967]"
                      : "text-[#c5bdb0] hover:bg-[#181b22]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="font-display text-base font-semibold tracking-wider">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="gothic-divider" />

          {user && profile ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                    isDM
                      ? "border-[#d4af37]/70 bg-[#d4af37]/15 text-[#d4af37]"
                      : "border-slate-600/60 bg-slate-800 text-slate-300"
                  }`}
                >
                  {isDM ? <Crown className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#e8e0cf]">{profile.username}</p>
                  <p className="text-[11px] uppercase tracking-wider text-[#d4af37]">
                    {isDM ? "Мастер Игры" : "Игрок"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-800/60 bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-300 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Выйти</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d4af37]/60 bg-[#d4af37]/15 px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#e8c967]"
            >
              <LogIn className="h-4 w-4" />
              <span>Войти / Регистрация</span>
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
