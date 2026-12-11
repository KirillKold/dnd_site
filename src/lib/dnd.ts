import type { CharacterStats, CharacterStatus, MapPinCategory } from "@/types/database";

export function calculateModifier(stat: number): number {
  return Math.floor((stat - 10) / 2);
}

export function formatModifier(stat: number): string {
  const mod = calculateModifier(stat);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function calculateProficiencyBonus(level: number): number {
  return Math.ceil(Math.max(1, level) / 4) + 1;
}

export const STAT_DEFINITIONS: Array<{
  key: keyof CharacterStats;
  abbr: string;
  label: string;
}> = [
  { key: "strength", abbr: "СИЛ", label: "Сила" },
  { key: "dexterity", abbr: "ЛОВ", label: "Ловкость" },
  { key: "constitution", abbr: "ТЕЛ", label: "Телосложение" },
  { key: "intelligence", abbr: "ИНТ", label: "Интеллект" },
  { key: "wisdom", abbr: "МДР", label: "Мудрость" },
  { key: "charisma", abbr: "ХАР", label: "Харизма" },
];

export const DEFAULT_STATS: CharacterStats = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
};

export function normalizeStats(raw: unknown): CharacterStats {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<CharacterStats>;
  return {
    strength: Number.isFinite(Number(obj.strength)) ? Number(obj.strength) : 10,
    dexterity: Number.isFinite(Number(obj.dexterity)) ? Number(obj.dexterity) : 10,
    constitution: Number.isFinite(Number(obj.constitution)) ? Number(obj.constitution) : 10,
    intelligence: Number.isFinite(Number(obj.intelligence)) ? Number(obj.intelligence) : 10,
    wisdom: Number.isFinite(Number(obj.wisdom)) ? Number(obj.wisdom) : 10,
    charisma: Number.isFinite(Number(obj.charisma)) ? Number(obj.charisma) : 10,
  };
}

export const STATUS_CONFIG: Record<
  CharacterStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  alive: {
    label: "Жив",
    badgeClass: "bg-emerald-950/80 text-emerald-300 border-emerald-700/60",
    dotClass: "bg-emerald-400",
  },
  wounded: {
    label: "Ранен",
    badgeClass: "bg-amber-950/80 text-amber-300 border-amber-700/60",
    dotClass: "bg-amber-400",
  },
  missing: {
    label: "Пропал",
    badgeClass: "bg-purple-950/80 text-purple-300 border-purple-700/60",
    dotClass: "bg-purple-400",
  },
};

export const PIN_CATEGORY_CONFIG: Record<
  MapPinCategory,
  {
    label: string;
    shortLabel: string;
    color: string;
    badgeClass: string;
  }
> = {
  city: {
    label: "Город / Твердыня",
    shortLabel: "Город",
    color: "#d4af37",
    badgeClass: "bg-amber-950/80 text-[#e8c967] border-[#d4af37]/50",
  },
  dungeon: {
    label: "Подземелье / Руины",
    shortLabel: "Подземелье",
    color: "#a855f7",
    badgeClass: "bg-purple-950/80 text-purple-300 border-purple-600/50",
  },
  quest: {
    label: "Задание",
    shortLabel: "Задание",
    color: "#38bdf8",
    badgeClass: "bg-sky-950/80 text-sky-300 border-sky-600/50",
  },
  danger: {
    label: "Опасность",
    shortLabel: "Опасность",
    color: "#ef4444",
    badgeClass: "bg-red-950/80 text-red-300 border-red-600/50",
  },
};
