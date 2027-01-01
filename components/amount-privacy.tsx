"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "eta:amount-privacy-hidden";

/** Without a provider amounts stay visible, so only opted-in views can hide them. */
const AmountPrivacyContext = createContext({
  isHidden: false,
  toggle: () => {},
});

function readStoredHidden() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeStoredHidden(hidden: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, hidden ? "1" : "0");
  } catch {
    // Storage can be unavailable in private browsing.
  }
}

export function AmountPrivacyProvider({ children }: { children: ReactNode }) {
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    setIsHidden(readStoredHidden());
  }, []);

  const toggle = useCallback(() => {
    setIsHidden((hidden) => {
      const next = !hidden;
      writeStoredHidden(next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ isHidden, toggle }), [isHidden, toggle]);

  return (
    <AmountPrivacyContext.Provider value={value}>
      {children}
    </AmountPrivacyContext.Provider>
  );
}

export function useAmountPrivacy() {
  return useContext(AmountPrivacyContext);
}
