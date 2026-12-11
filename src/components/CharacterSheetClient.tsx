"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  Footprints,
  Heart,
  Info,
  Pencil,
  Shield,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import {
  STAT_DEFINITIONS,
  calculateProficiencyBonus,
  formatModifier,
  normalizeStats,
} from "@/lib/dnd";
import type { Character } from "@/types/database";
import { PortraitFrame } from "./PortraitFrame";
import { StatusBadge } from "./StatusBadge";
import { CharacterFormModal } from "./CharacterFormModal";

interface CharacterSheetClientProps {
  initialCharacter: Character;
}

export function CharacterSheetClient({ initialCharacter }: CharacterSheetClientProps) {
  const router = useRouter();
  const { user, isDM } = useAuth();
  const [character, setCharacter] = useState<Character>({
    ...initialCharacter,
    stats: normalizeStats(initialCharacter.stats),
  });
  const [activeTab, setActiveTab] = useState<"background" | "equipment">("background");
  const [editOpen, setEditOpen] = useState(false);

  const canEdit =
    !character.is_fallback && !!user && (user.id === character.user_id || isDM);

  const hpPercent = Math.min(
    100,
    Math.max(0, Math.round((character.current_hp / Math.max(1, character.max_hp)) * 100))
  );
  const proficiencyBonus = calculateProficiencyBonus(character.level);

  const backstoryParagraphs = character.backstory
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const inventoryLines = character.inventory
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  function handleSaved(updated: Character) {
    setCharacter(updated);
    setEditOpen(false);
    router.refresh();
  }

  function handleDeleted() {
    setEditOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb + Edit Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#a69e8e] hover:text-[#d4af37] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Назад к героям</span>
        </Link>

        {canEdit && (
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37] bg-gradient-to-b from-[#d4af37]/25 to-[#d4af37]/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#e8c967] shadow-[0_0_20px_rgba(212,175,55,0.16)] transition hover:bg-[#d4af37]/30 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Редактировать</span>
          </button>
        )}
      </div>

      {character.is_fallback && (
        <div className="flex items-start gap-3 rounded-xl border border-[#d4af37]/25 bg-[#181b22] px-4 py-3 text-xs text-[#c5bdb0]">
          <Info className="h-4 w-4 shrink-0 text-[#d4af37] mt-0.5" />
          <span>
            Это демонстрационный образ героя. Инициализируйте таблицы базы данных и войдите в
            аккаунт, чтобы создавать и редактировать постоянных персонажей кампании.
          </span>
        </div>
      )}

      {/* Hero Header Card */}
      <section className="gothic-card overflow-hidden rounded-2xl">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Large Portrait */}
          <div className="md:col-span-4 lg:col-span-4 relative min-h-[280px] md:min-h-[340px] border-b md:border-b-0 md:border-r border-[#d4af37]/20">
            <PortraitFrame
              name={character.name}
              characterClass={character.character_class}
              avatarUrl={character.avatar_url}
              className="h-full w-full min-h-[280px] md:min-h-[340px]"
            />
          </div>

          {/* Identity & Combat Vitals */}
          <div className="md:col-span-8 lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4af37]/50 bg-[#d4af37]/12 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#e8c967]">
                  <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
                  Уровень {character.level}
                </span>
                <StatusBadge status={character.status} size="md" />
              </div>

              <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold tracking-wide text-[#f4ede0]">
                {character.name}
              </h1>

              <p className="mt-1.5 text-sm sm:text-base font-medium text-[#d4af37]">
                {character.race} &bull; {character.character_class}
              </p>

              {character.short_bio && (
                <p className="mt-4 text-sm leading-relaxed text-[#b8b0a0] italic border-l-2 border-[#d4af37]/40 pl-4">
                  &laquo;{character.short_bio}&raquo;
                </p>
              )}
            </div>

            {/* Vitals Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-xl border border-[#d4af37]/25 bg-[#11141a] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9a9080]">
                  <Shield className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>Класс Доспеха</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#f4ede0]">
                  {character.armor_class}
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-xl border border-rose-500/25 bg-[#11141a] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9a9080]">
                  <Heart className="h-3.5 w-3.5 text-rose-400" />
                  <span>Хиты</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#f4ede0]">
                  {character.current_hp}
                  <span className="text-sm font-normal text-[#8d8578]">
                    {" "}
                    / {character.max_hp}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      hpPercent > 50
                        ? "bg-emerald-500"
                        : hpPercent > 25
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }`}
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-700/60 bg-[#11141a] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9a9080]">
                  <Footprints className="h-3.5 w-3.5 text-sky-400" />
                  <span>Скорость</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#f4ede0]">
                  {character.speed}
                  <span className="ml-1 text-xs font-normal text-[#8d8578]">фт.</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-700/60 bg-[#11141a] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9a9080]">
                  <Sparkles className="h-3.5 w-3.5 text-[#d4af37]" />
                  <span>Бонус мастерства</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#e8c967]">
                  +{proficiencyBonus}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Core Attributes */}
      <section aria-label="Основные характеристики">
        <div className="flex items-center gap-3 mb-4">
          <h2 className="font-display text-xl font-bold tracking-wider uppercase text-[#e8c967]">
            Характеристики
          </h2>
          <div className="gothic-divider flex-1" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {STAT_DEFINITIONS.map((def) => {
            const value = character.stats[def.key];
            const mod = formatModifier(value);
            return (
              <div
                key={def.key}
                className="gothic-card flex flex-col items-center justify-between rounded-xl px-4 py-5 text-center"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9a9080]">
                  {def.label}
                </span>
                <div className="my-2.5 flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37]/45 bg-[#0f1115] text-2xl font-bold text-[#e8c967] shadow-[inset_0_0_14px_rgba(212,175,55,0.14)]">
                  {mod}
                </div>
                <div className="rounded-md border border-slate-700/80 bg-[#11141a] px-3 py-0.5 text-xs font-semibold text-[#d5cdc0]">
                  {def.abbr} {value}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Background & Equipment Tabs */}
      <section className="gothic-card overflow-hidden rounded-2xl">
        <div className="flex border-b border-[#d4af37]/20 bg-[#13161d]" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "background"}
            onClick={() => setActiveTab("background")}
            className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-6 py-4 text-xs sm:text-sm font-semibold uppercase tracking-widest transition cursor-pointer ${
              activeTab === "background"
                ? "border-b-2 border-[#d4af37] bg-[#181b22] text-[#e8c967]"
                : "text-[#9a9080] hover:text-[#e8e0cf]"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span className="font-display text-base font-bold">Предыстория</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "equipment"}
            onClick={() => setActiveTab("equipment")}
            className={`flex flex-1 sm:flex-none items-center justify-center gap-2 px-6 py-4 text-xs sm:text-sm font-semibold uppercase tracking-widest transition cursor-pointer ${
              activeTab === "equipment"
                ? "border-b-2 border-[#d4af37] bg-[#181b22] text-[#e8c967]"
                : "text-[#9a9080] hover:text-[#e8e0cf]"
            }`}
          >
            <Backpack className="h-4 w-4" />
            <span className="font-display text-base font-bold">Снаряжение и заметки</span>
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {activeTab === "background" ? (
            backstoryParagraphs.length > 0 ? (
              <div className="space-y-4 max-w-3xl">
                {backstoryParagraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className={`text-sm sm:text-base leading-relaxed text-[#d6cebf] ${
                      idx === 0
                        ? "first-letter:float-left first-letter:mr-2.5 first-letter:font-display first-letter:text-4xl first-letter:font-bold first-letter:leading-none first-letter:text-[#d4af37]"
                        : ""
                    }`}
                  >
                    {para}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-[#8d8578]">
                Летопись этого героя ещё не начертана.
              </p>
            )
          ) : inventoryLines.length > 0 ? (
            <ul className="space-y-2.5 max-w-3xl">
              {inventoryLines.map((line, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-[#d4af37]/12 bg-[#12151c] px-4 py-2.5 text-sm text-[#ddd5c5]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#d4af37]" />
                  <span>{line.replace(/^[-*•]\s*/, "")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm italic text-[#8d8578]">
              Походная сумка пуста. Добавьте оружие, реликвии или путевые заметки в режиме
              редактирования.
            </p>
          )}
        </div>
      </section>

      {/* Edit Modal */}
      {editOpen && user && (
        <CharacterFormModal
          mode="edit"
          userId={user.id}
          initialCharacter={character}
          onClose={() => setEditOpen(false)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
