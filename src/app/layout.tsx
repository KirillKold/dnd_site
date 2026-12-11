import type { Metadata } from "next";
import { Cormorant_SC, Inter } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { AuthProvider } from "@/context/AuthProvider";
import { Navbar } from "@/components/Navbar";

const cormorantSc = Cormorant_SC({
  subsets: ["cyrillic", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const inter = Inter({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Хроники Пепельного Предела | Кампания D&D",
  description:
    "Мрачный готический портал кампании Dungeons & Dragons — герои отряда, листы персонажей и интерактивная карта мира.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${cormorantSc.variable} ${inter.variable} dark`}>
      <body className="min-h-screen bg-[#0f1115] text-[#e8e0cf] antialiased flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#d4af37]/15 bg-[#0c0e12]/90 py-6 text-center text-xs text-[#8b8477]">
            <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold tracking-widest uppercase text-[#d4af37]/85">
                Хроники Пепельного Предела
              </span>
              <span>Летописный свод кампании &bull; Тёмные Земли</span>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
