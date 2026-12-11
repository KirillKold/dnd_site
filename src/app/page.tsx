import React from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FALLBACK_CHARACTERS } from "@/lib/fallback-data";
import { normalizeStats } from "@/lib/dnd";
import type { Character } from "@/types/database";
import { HeroGridClient } from "@/components/HeroGridClient";

export const dynamic = "force-dynamic";

async function loadCharacters(): Promise<{
  characters: Character[];
  isFallback: boolean;
}> {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return { characters: FALLBACK_CHARACTERS, isFallback: true };
    }

    const normalized: Character[] = data.map((row) => ({
      ...(row as Character),
      stats: normalizeStats(row.stats),
    }));

    return { characters: normalized, isFallback: false };
  } catch {
    return { characters: FALLBACK_CHARACTERS, isFallback: true };
  }
}

export default async function HomePage() {
  const { characters, isFallback } = await loadCharacters();

  return <HeroGridClient initialCharacters={characters} initialIsFallback={isFallback} />;
}
