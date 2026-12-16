import type { Metadata } from "next";
import {
  Barlow_Condensed,
  Cairo,
  Inter,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ChunkErrorRecovery } from "@/components/layout/ChunkErrorRecovery";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-barlow",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Score inshot — Live Broadcast Scoreboard & Overlay Studio",
  description:
    "Score inshot: Data-driven live broadcast graphics, scoreboard controller, and OBS/vMix overlay studio for soccer and multi-sport productions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${barlow.variable} ${cairo.variable} ${jetbrains.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-transparent text-slate-100 selection:bg-sky-500/30"
      >
        <ChunkErrorRecovery />
        {children}
      </body>
    </html>
  );
}
