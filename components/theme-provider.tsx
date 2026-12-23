"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import { type ThemeProviderProps } from "next-themes"
import { SkyThemeProvider } from "@/components/sky-theme"

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <SkyThemeProvider>{children}</SkyThemeProvider>
    </NextThemesProvider>
  )
}
