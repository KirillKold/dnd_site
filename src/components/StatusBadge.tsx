import React from "react";
import { STATUS_CONFIG } from "@/lib/dnd";
import type { CharacterStatus } from "@/types/database";

interface StatusBadgeProps {
  status: CharacterStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.alive;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold uppercase tracking-wider ${
        cfg.badgeClass
      } ${size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-[10px]"}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
}
