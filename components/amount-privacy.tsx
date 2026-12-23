"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/** Without a provider amounts stay visible, so only opted-in views can hide them. */
const AmountPrivacyContext = createContext({
  isHidden: false,
  toggle: () => {},
});

export function AmountPrivacyProvider({ children }: { children: ReactNode }) {
  const [isHidden, setIsHidden] = useState(false);
  const value = useMemo(
    () => ({ isHidden, toggle: () => setIsHidden((hidden) => !hidden) }),
    [isHidden],
  );

  return (
    <AmountPrivacyContext.Provider value={value}>
      {children}
    </AmountPrivacyContext.Provider>
  );
}

export function useAmountPrivacy() {
  return useContext(AmountPrivacyContext);
}
