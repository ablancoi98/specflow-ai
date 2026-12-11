"use client";

import { useSyncExternalStore } from "react";

export type MutationResult = { ok: boolean; message: string; field?: string };
type Listener = () => void;

let notice: MutationResult | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function notify(result: MutationResult) {
  if (!result.ok) return;
  if (notice?.message === result.message) {
    return;
  }
  notice = result;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    notice = null;
    timer = undefined;
    emit();
  }, 4000);
  emit();
}

export function NotificationToaster() {
  const currentNotice = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => notice,
    () => null,
  );
  if (!currentNotice) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:right-6 sm:max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-lg">
        {currentNotice.message}
      </div>
    </div>
  );
}
