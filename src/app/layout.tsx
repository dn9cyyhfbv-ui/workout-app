import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { TrainingProvider } from "@/components/training-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meso — lift more than last time",
  description: "A week board and a simple session log for lifting more than you did before.",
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
  themeColor: "#f7f8f5",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <TrainingProvider>
          <Suspense fallback={<div className="p-6 text-sm text-zinc-400">Loading Meso…</div>}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </TrainingProvider>
      </body>
    </html>
  );
}
