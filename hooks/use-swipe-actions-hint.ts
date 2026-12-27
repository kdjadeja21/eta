"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

const STORAGE_KEY = "eta:swipe-actions-hint-seen:v2";
const SESSION_PEEK_KEY = "eta:swipe-actions-hint-peeked:v2";
const PEEK_OFFSET = -104;
const SETTLE_MS = 550;
const PEEK_MS = 1200;
const VISIBILITY_THRESHOLD = 0.6;

let sessionPeeked = false;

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

export function resetSwipeActionsHint() {
  sessionPeeked = false;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private browsing.
  }
  try {
    window.sessionStorage.removeItem(SESSION_PEEK_KEY);
  } catch {
    // In-memory fallback is already cleared.
  }
}

function hasPeekedThisSession() {
  if (sessionPeeked) return true;
  try {
    return window.sessionStorage.getItem(SESSION_PEEK_KEY) === "1";
  } catch {
    return sessionPeeked;
  }
}

function markPeekedThisSession() {
  sessionPeeked = true;
  try {
    window.sessionStorage.setItem(SESSION_PEEK_KEY, "1");
  } catch {
    // In-memory fallback already records the peek for this visit.
  }
}

function shouldPlaySwipeActionsHint() {
  if (typeof window === "undefined") return false;
  if (hasSeenSwipeActionsHint()) return false;
  if (hasPeekedThisSession()) return false;
  if (!window.matchMedia("(max-width: 767px)").matches) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  return true;
}

export function useSwipeActionsHint(
  enabled: boolean,
  setOffset: (value: number, animate: boolean) => void,
  targetRef: RefObject<HTMLElement | null>,
) {
  const timeoutIds = useRef<number[]>([]);
  const peeking = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const clearTimers = useCallback(() => {
    timeoutIds.current.forEach((id) => window.clearTimeout(id));
    timeoutIds.current = [];
  }, []);

  const disconnectObserver = useCallback(() => {
    observerRef.current?.disconnect();
    observerRef.current = null;
  }, []);

  const cancelPeek = useCallback(() => {
    disconnectObserver();
    clearTimers();
    if (!peeking.current) return;
    peeking.current = false;
    setOffset(0, true);
  }, [clearTimers, disconnectObserver, setOffset]);

  useEffect(() => {
    if (!enabled || !shouldPlaySwipeActionsHint()) return;

    const startSettleTimer = () => {
      const settleId = window.setTimeout(() => {
        if (!shouldPlaySwipeActionsHint()) return;
        markPeekedThisSession();
        peeking.current = true;
        setOffset(PEEK_OFFSET, true);
        const resetId = window.setTimeout(() => {
          peeking.current = false;
          setOffset(0, true);
        }, PEEK_MS);
        timeoutIds.current.push(resetId);
      }, SETTLE_MS);
      timeoutIds.current.push(settleId);
    };

    const target = targetRef.current;
    if (typeof IntersectionObserver === "undefined") {
      startSettleTimer();
    } else if (target) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry || entry.intersectionRatio < VISIBILITY_THRESHOLD) return;
          observer.disconnect();
          if (observerRef.current === observer) {
            observerRef.current = null;
          }
          startSettleTimer();
        },
        { threshold: VISIBILITY_THRESHOLD },
      );
      observerRef.current = observer;
      observer.observe(target);
    }

    return () => {
      disconnectObserver();
      clearTimers();
      if (peeking.current) {
        peeking.current = false;
        setOffset(0, true);
      }
    };
  }, [clearTimers, disconnectObserver, enabled, setOffset, targetRef]);

  return cancelPeek;
}
