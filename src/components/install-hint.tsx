"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => undefined;
}

function shouldShowInstallHint() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  return iphone && !standalone;
}

export function InstallHint() {
  const show = useSyncExternalStore(subscribe, shouldShowInstallHint, () => false);
  if (!show) return null;
  return (
    <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
      <p className="font-heading text-2xl">Add Meso to your Home Screen</p>
      <p className="mt-1 text-sm text-muted-foreground">
        In Safari, tap Share, then Add to Home Screen. Meso opens full screen, like an app, with your training log.
      </p>
    </div>
  );
}
