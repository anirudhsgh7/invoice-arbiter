"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "invoice-arbiter:sidebar-collapsed";
const CHANGE_EVENT = "invoice-arbiter:sidebar-collapsed-change";

let fallbackCollapsed = false;

function subscribe(onStoreChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };
  const onLocalChange = () => onStoreChange();

  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onLocalChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onLocalChange);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return fallbackCollapsed;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function setCollapsed(next: boolean): void {
  fallbackCollapsed = next;

  try {
    window.localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // The in-memory value still works when storage is unavailable.
  }

  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSidebarCollapsed(): {
  collapsed: boolean;
  toggle: () => void;
} {
  const collapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const toggle = useCallback(() => {
    setCollapsed(!getSnapshot());
  }, []);

  return { collapsed, toggle };
}
