import React from "react";
import Link from "next/link";
import { Heart, Shield, Sparkles } from "lucide-react";
import type { Character } from "@/types/database";
import { PortraitFrame } from "./PortraitFrame";
import { StatusBadge } from "./StatusBadge";

interface HeroCardProps {
  character: Character;
  isOwnedByUser?: boolean;
}

export function HeroCard({ character, isOwnedByUser = false }: HeroCardProps) {
  const hpPercent = Math.min(
    100,
    Math.max(0, Math.round((character.current_hp / Math.max(1, character.max_hp)) * 100))
  );

  return (
    <Link
      href={`/characters/${character.id}`}
      className="group gothic-card gothic-card-hover flex flex-col overflow-hidden rounded-xl focus:outline-none focus:ring-2 focus:ring-[#d4af37]/60"
    >
      {/* Portrait Area */}
      <div className="relative h-60 w-full overflow-hidden border-b border-[#d4af37]/15">
        <PortraitFrame
          name={character.name}
          characterClass={character.character_class}
          avatarUrl={character.avatar_url}
          className="h-full w-full"
        />

        {/* Level Medallion */}
        <div className="absolute left-3 top-3 flex items-center gap-1 rounded-md border border-[#d4af37]/50 bg-[#0f1115]/90 px-2.5 py-1 text-xs font-bold text-[#e8c967] backdrop-blur-sm">
          <Sparkles className="h-3 w-3 text-[#d4af37]" />
          <span>УР. {character.level}</span>
        </div>

        {/* Status Badge */}
        <div className="absolute right-3 top-3">
          <StatusBadge status={character.status} />
        </div>

        {/* Owner pill */}
        {isOwnedByUser && (
          <div className="absolute bottom-3 left-3 rounded border border-[#d4af37]/40 bg-[#d4af37]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-[#e8c967] backdrop-blur-sm">
            Ваш герой
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold tracking-wide text-[#f0e9d8] group-hover:text-[#d4af37] transition line-clamp-1">
          {character.name}
        </h3>
        <p className="mt-1 text-xs font-medium text-[#d4af37]/90">
          {character.race} &bull; {character.character_class}
        </p>

        {character.short_bio && (
          <p className="mt-3 text-xs leading-relaxed text-[#a69e8e] line-clamp-2">
            {character.short_bio}
          </p>
        )}

        {/* Quick Combat Footer */}
        <div className="mt-auto pt-4">
          <div className="gothic-divider mb-3 opacity-60" />
          <div className="flex items-center justify-between text-xs text-[#c5bdb0]">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#d4af37]" />
              <span className="font-semibold text-[#e8e0cf]">{character.armor_class}</span>
              <span className="text-[11px] text-[#8d8578]">КД</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                <span className="font-semibold text-[#e8e0cf]">
                  {character.current_hp}/{character.max_hp}
                </span>
              </div>
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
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
          </div>
        </div>
      </div>
    </Link>
  );
}
