"use client";

import React, { useState } from "react";
import { Flame, Shield, Skull, Sparkles, Swords, Wand2 } from "lucide-react";

interface PortraitFrameProps {
  name: string;
  characterClass: string;
  avatarUrl: string | null;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function pickEmblem(characterClass: string) {
  const lower = characterClass.toLowerCase();
  if (
    lower.includes("paladin") ||
    lower.includes("fighter") ||
    lower.includes("knight") ||
    lower.includes("паладин") ||
    lower.includes("воин") ||
    lower.includes("рыцарь")
  ) {
    return { Icon: Shield, accent: "from-amber-900/40 via-[#1b1e28] to-[#0f1115]" };
  }
  if (
    lower.includes("wizard") ||
    lower.includes("sorcerer") ||
    lower.includes("warlock") ||
    lower.includes("волшебник") ||
    lower.includes("чародей") ||
    lower.includes("колдун") ||
    lower.includes("маг")
  ) {
    return { Icon: Wand2, accent: "from-indigo-950/60 via-[#1b1e28] to-[#0f1115]" };
  }
  if (
    lower.includes("cleric") ||
    lower.includes("forge") ||
    lower.includes("druid") ||
    lower.includes("жрец") ||
    lower.includes("кузн") ||
    lower.includes("друид")
  ) {
    return { Icon: Flame, accent: "from-orange-950/50 via-[#1b1e28] to-[#0f1115]" };
  }
  if (
    lower.includes("rogue") ||
    lower.includes("assassin") ||
    lower.includes("phantom") ||
    lower.includes("плут") ||
    lower.includes("убийца") ||
    lower.includes("фантом")
  ) {
    return { Icon: Skull, accent: "from-purple-950/60 via-[#1b1e28] to-[#0f1115]" };
  }
  if (
    lower.includes("barbarian") ||
    lower.includes("ranger") ||
    lower.includes("monk") ||
    lower.includes("варвар") ||
    lower.includes("следопыт") ||
    lower.includes("монах")
  ) {
    return { Icon: Swords, accent: "from-red-950/50 via-[#1b1e28] to-[#0f1115]" };
  }
  return { Icon: Sparkles, accent: "from-amber-950/40 via-[#1b1e28] to-[#0f1115]" };
}

export function PortraitFrame({
  name,
  characterClass,
  avatarUrl,
  className = "",
}: PortraitFrameProps) {
  const [imgError, setImgError] = useState(false);
  const { Icon, accent } = pickEmblem(characterClass);

  if (avatarUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#12151c] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1115]/85 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${accent} ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d4af37]/50" />
        <div className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-[#d4af37]/35" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d4af37]/45 bg-[#0f1115]/80 text-[#d4af37] shadow-[0_0_24px_rgba(212,175,55,0.2)]">
          <Icon className="h-7 w-7" />
        </div>
        <span className="font-display text-2xl font-bold tracking-[0.2em] text-[#e8c967]/90">
          {getInitials(name)}
        </span>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1115]/80 via-transparent to-transparent" />
    </div>
  );
}
