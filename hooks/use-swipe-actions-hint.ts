"use client";

import { useCallback, useEffect, useRef } from "react";

const STORAGE_KEY = "eta:swipe-actions-hint-seen";
const PEEK_OFFSET = -52;
const SETTLE_MS = 550;
const PEEK_MS = 700;

export function hasSeenSwipeActionsHint() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return true;
  }
}

export function markSwipeActionsHintSeen() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

function shouldPlaySwipeActionsHint() {
  if (typeof window === "undefined") return false;
  if (hasSeenSwipeActionsHint()) return false;
  if (!window.matchMedia("(max-width: 767px)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  return true;
}

export function useSwipeActionsHint(
  enabled: boolean,
  setOffset: (value: number, animate: boolean) => void,
) {
  const timeoutIds = useRef<number[]>([]);
  const peeking = useRef(false);

  const clearTimers = useCallback(() => {
    timeoutIds.current.forEach((id) => window.clearTimeout(id));
    timeoutIds.current = [];
  }, []);

  const cancelPeek = useCallback(() => {
    clearTimers();
    if (!peeking.current) return;
    peeking.current = false;
    setOffset(0, true);
  }, [clearTimers, setOffset]);

  useEffect(() => {
    if (!enabled || !shouldPlaySwipeActionsHint()) return;

    const settleId = window.setTimeout(() => {
      if (!shouldPlaySwipeActionsHint()) return;
      markSwipeActionsHintSeen();
      peeking.current = true;
      setOffset(PEEK_OFFSET, true);
      const resetId = window.setTimeout(() => {
        peeking.current = false;
        setOffset(0, true);
      }, PEEK_MS);
      timeoutIds.current.push(resetId);
    }, SETTLE_MS);
    timeoutIds.current.push(settleId);

    return () => {
      clearTimers();
      if (peeking.current) {
        peeking.current = false;
        setOffset(0, true);
      }
    };
  }, [clearTimers, enabled, setOffset]);

  return cancelPeek;
}
