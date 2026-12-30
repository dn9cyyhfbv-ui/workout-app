import type { Metadata } from "next";
import { Suspense } from "react";
import { Barlow_Condensed, Geist_Mono, Source_Sans_3 } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { TrainingProvider } from "@/components/training-provider";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
});

const barlow = Barlow_Condensed({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meso — workout tracking",
  description: "Mesocycle training with gym-floor logging, RIR targets, and weekly volume landmarks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sourceSans.variable} ${barlow.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <TrainingProvider>
          <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading Meso…</div>}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </TrainingProvider>
      </body>
    </html>
  );
}
