"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Compass } from "lucide-react";
import type { MapPin } from "@/types/database";

const WorldMapClient = dynamic(
  () => import("./WorldMapClient").then((mod) => mod.WorldMapClient),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="gothic-card flex h-[60vh] flex-col items-center justify-center rounded-2xl">
          <Compass className="h-10 w-10 animate-spin text-[#d4af37]" />
          <p className="mt-4 font-display text-base font-semibold uppercase tracking-widest text-[#c5bdb0]">
            Разворачиваем пергамент картографа...
          </p>
        </div>
      </div>
    ),
  }
);

interface WorldMapLoaderProps {
  initialPins: MapPin[];
  initialIsFallback: boolean;
}

export function WorldMapLoader({ initialPins, initialIsFallback }: WorldMapLoaderProps) {
  return <WorldMapClient initialPins={initialPins} initialIsFallback={initialIsFallback} />;
}
