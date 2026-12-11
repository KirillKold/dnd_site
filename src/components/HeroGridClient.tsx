"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Info, Plus, Search, Shield, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthProvider";
import { STATUS_CONFIG } from "@/lib/dnd";
import type { Character, CharacterStatus } from "@/types/database";
import { HeroCard } from "./HeroCard";
import { CharacterFormModal } from "./CharacterFormModal";

interface HeroGridClientProps {
  initialCharacters: Character[];
  initialIsFallback: boolean;
}

export function HeroGridClient({
  initialCharacters,
  initialIsFallback,
}: HeroGridClientProps) {
  const router = useRouter();
  const { user, isDM, loading: authLoading } = useAuth();
  const [characters, setCharacters] = useState<Character[]>(initialCharacters);
  const [isFallback, setIsFallback] = useState<boolean>(initialIsFallback);
  const [statusFilter, setStatusFilter] = useState<"all" | CharacterStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const userHasCharacter = useMemo(() => {
    if (!user) return false;
    return characters.some((c) => !c.is_fallback && c.user_id === user.id);
  }, [characters, user]);

  const showCreateButton = !authLoading && !!user && (!userHasCharacter || isDM);

  const filteredCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return characters.filter((char) => {
      if (statusFilter !== "all" && char.status !== statusFilter) return false;
      if (!q) return true;
      return (
        char.name.toLowerCase().includes(q) ||
        char.race.toLowerCase().includes(q) ||
        char.character_class.toLowerCase().includes(q)
      );
    });
  }, [characters, statusFilter, searchQuery]);

  function handleCreated(newChar: Character) {
    setCreateOpen(false);
    setCharacters((prev) => {
      const realOnly = isFallback ? [] : prev.filter((c) => !c.is_fallback);
      return [newChar, ...realOnly];
    });
    setIsFallback(false);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Gothic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-gradient-to-br from-[#181c26] via-[#13161e] to-[#0f1115] px-6 py-10 sm:px-10 sm:py-12 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)]">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#d4af37]/8 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e8c967]">
              <Sparkles className="h-3 w-3" />
              <span>Летопись активного отряда</span>
            </div>
            <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-[#f4ede0]">
              Герои Пепельного Предела
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#a69e8e]">
              Изучите хроники братства, оцените их боевую закалку, былые деяния и священные
              реликвии, прежде чем шагнуть за ворота освещённых фонарями твердынь.
            </p>
          </div>

          {showCreateButton && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#d4af37] bg-gradient-to-b from-[#d4af37] to-[#b08d26] px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#0f1115] shadow-[0_0_28px_rgba(212,175,55,0.28)] transition hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Создать персонажа</span>
            </button>
          )}
        </div>
      </section>

      {/* Fallback Preview Notice */}
      {isFallback && (
        <div className="flex items-start gap-3 rounded-xl border border-[#d4af37]/30 bg-[#181b22]/90 px-4 py-3.5 text-xs sm:text-sm text-[#c8bfae]">
          <Info className="h-4 w-4 shrink-0 text-[#d4af37] mt-0.5" />
          <p>
            <strong className="text-[#e8c967]">Демонстрационная летопись:</strong> показаны
            образцы героев кампании, пока таблица персонажей в базе данных пуста или ещё не
            создана. Выполните подготовленный SQL-скрипт схемы в хранилище данных, чтобы вести
            живую хронику вашего отряда.
          </p>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "alive", "wounded", "missing"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                statusFilter === status
                  ? "border-[#d4af37]/70 bg-[#d4af37]/15 text-[#e8c967]"
                  : "border-slate-800 bg-[#181b22] text-[#9a9080] hover:border-slate-700 hover:text-[#e8e0cf]"
              }`}
            >
              {status === "all"
                ? `Все (${characters.length})`
                : STATUS_CONFIG[status].label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7d7568]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по имени, расе, классу..."
            className="w-full rounded-lg border border-slate-800 bg-[#181b22] py-2 pl-9 pr-3 text-sm text-[#e8e0cf] placeholder-[#7d7568] focus:border-[#d4af37]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Character Cards Grid */}
      {filteredCharacters.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredCharacters.map((char) => (
            <HeroCard
              key={char.id}
              character={char}
              isOwnedByUser={!!user && !char.is_fallback && char.user_id === user.id}
            />
          ))}
        </div>
      ) : (
        <div className="gothic-card flex flex-col items-center justify-center rounded-xl py-16 text-center px-6">
          <Shield className="h-10 w-10 text-[#d4af37]/50" />
          <h3 className="mt-4 font-display text-xl font-semibold text-[#e8e0cf]">
            Герои не найдены
          </h3>
          <p className="mt-1 text-sm text-[#9a9080]">
            Измените фильтр состояния или поисковый запрос, чтобы отыскать других участников
            похода.
          </p>
        </div>
      )}

      {/* Create Character Modal */}
      {createOpen && user && (
        <CharacterFormModal
          mode="create"
          userId={user.id}
          onClose={() => setCreateOpen(false)}
          onSaved={handleCreated}
        />
      )}
    </div>
  );
}
