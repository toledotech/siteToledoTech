"use client";

import { Pause, Play } from "lucide-react";
import { useSyncExternalStore } from "react";

// O estado fica no <html>: vale para todas as animações e sobrevive à navegação.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isPaused = () => document.documentElement.dataset.motion === "paused";

export function MotionToggle({ label, className = "" }: { label: string; className?: string }) {
  const paused = useSyncExternalStore(subscribe, isPaused, () => false);

  function toggle() {
    document.documentElement.dataset.motion = paused ? "running" : "paused";
    listeners.forEach((listener) => listener());
  }

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={toggle}
      className={`flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground motion-reduce:hidden ${className}`}
    >
      {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
      {label}
    </button>
  );
}
