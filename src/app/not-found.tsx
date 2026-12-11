import Link from "next/link";
import { Compass, Shield } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="gothic-card rounded-2xl p-10 space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#d4af37]">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#f4ede0]">
          Затеряно в туманах
        </h1>
        <p className="text-sm text-[#a69e8e]">
          Свиток или герой, которого вы ищете, не значится в летописях Пепельного Предела.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-[#d4af37]/60 bg-[#d4af37]/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#e8c967] hover:bg-[#d4af37]/25 transition"
          >
            <Shield className="h-4 w-4" />
            <span>Вернуться к героям</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
