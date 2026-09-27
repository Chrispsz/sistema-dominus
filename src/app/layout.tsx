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
  title: "Naruto OL — Central do Ninja | Simulador de Combos & Formações",
  description:
    "Simulador de combos e recomendador de formações para Naruto OL (火影忍者：忍者新世代) com dados oficiais de 255 ninjas: perseguições, estados, meta, guias e o time perfeito para cada cenário.",
  keywords: ["Naruto OL", "simulador de combos", "火影忍者OL", "忍者新世代", "formações", "追打", "guia"],
  openGraph: {
    title: "Naruto OL — Central do Ninja",
    description: "Simulador de combos & formador de formações com dados oficiais do jogo.",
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
