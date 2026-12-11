import React from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { FALLBACK_MAP_PINS } from "@/lib/fallback-data";
import type { MapPin } from "@/types/database";
import { WorldMapLoader } from "@/components/WorldMapLoader";

export const dynamic = "force-dynamic";

async function loadMapPins(): Promise<{ pins: MapPin[]; isFallback: boolean }> {
  try {
    const supabase = createSupabaseServerClient();
    const { data, error } = await supabase
      .from("map_pins")
      .select("*")
      .order("created_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return { pins: FALLBACK_MAP_PINS, isFallback: true };
    }

    return { pins: data as MapPin[], isFallback: false };
  } catch {
    return { pins: FALLBACK_MAP_PINS, isFallback: true };
  }
}

export default async function WorldMapPage() {
  const { pins, isFallback } = await loadMapPins();

  return <WorldMapLoader initialPins={pins} initialIsFallback={isFallback} />;
}
