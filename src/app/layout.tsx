import type { Metadata, Viewport } from "next";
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
  applicationName: "Meso",
  appleWebApp: {
    capable: true,
    title: "Meso",
    statusBarStyle: "black-translucent",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    apple: "/apple-touch-icon.png",
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#1a1712",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
