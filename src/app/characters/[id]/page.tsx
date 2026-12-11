import React from "react";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FALLBACK_CHARACTERS } from "@/lib/fallback-data";
import { normalizeStats } from "@/lib/dnd";
import type { Character } from "@/types/database";
import { CharacterSheetClient } from "@/components/CharacterSheetClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function loadCharacter(id: string): Promise<Character | null> {
  const fallbackMatch = FALLBACK_CHARACTERS.find((c) => c.id === id);
  if (fallbackMatch) {
    return fallbackMatch;
  }

  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      ...(data as Character),
      stats: normalizeStats(data.stats),
    };
  } catch {
    return null;
  }
}

export default async function CharacterPage({ params }: PageProps) {
  const { id } = await params;
  const character = await loadCharacter(id);

  if (!character) {
    notFound();
  }

  return <CharacterSheetClient initialCharacter={character} />;
}
