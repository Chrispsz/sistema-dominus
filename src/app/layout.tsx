import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SISTEMA DOMINUS — Naruto OL CN | Chase Engine & Intel",
  description:
    "Sistema de domínio do Naruto OL (火影忍者OL): engine de permutações de combos (chase), otimizador de formações por cenário, central de inteligência com horários CN→Brasília, códigos de brinde, WeChat e meta 2026 — com dados oficiais de 346 ninjas.",
  keywords: ["Naruto OL", "Sistema Dominus", "simulador de combos", "火影忍者OL", "忍者新世代", "formações", "chase", "meta CN", "F2P", "cdkey"],
  openGraph: {
    title: "SISTEMA DOMINUS — Naruto OL CN",
    description: "Chase engine + central de inteligência para dominar o Naruto OL chinês sendo F2P.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
