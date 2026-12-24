import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AuthToast } from "@/components/auth-toast";
import { VisualViewportOffset } from "@/components/visual-viewport-offset";
import { VISUAL_VIEWPORT_INLINE_SCRIPT } from "@/lib/visual-viewport";
import { CLERK_APPEARANCE } from "@/lib/clerk-appearance";

// Fonts are committed (latin + latin-ext) because next/font/google downloads them
// during the build, which fails under Turbopack when Google returns URLs
// containing "&" (vercel/next.js#99114).
const plexSans = localFont({
  variable: "--font-ibm-plex-sans",
  src: "./fonts/ibm-plex-sans.woff2",
  weight: "400 700",
});

const plexMono = localFont({
  variable: "--font-ibm-plex-mono",
  src: [
    { path: "./fonts/ibm-plex-mono-400.woff2", weight: "400" },
    { path: "./fonts/ibm-plex-mono-500.woff2", weight: "500" },
  ],
});

// Fonts of the sky theme, loaded only by pages that use them.
const dmSans = localFont({
  variable: "--font-daily-sans",
  src: "./fonts/dm-sans.woff2",
  weight: "100 1000",
  preload: false,
});

const fraunces = localFont({
  variable: "--font-daily-display",
  src: "./fonts/fraunces-700.woff2",
  weight: "700",
  adjustFontFallback: "Times New Roman",
  preload: false,
});

const manrope = localFont({
  variable: "--font-daily-numeric",
  src: "./fonts/manrope-700.woff2",
  weight: "700",
  preload: false,
});

const fontVariables = [plexSans, plexMono, dmSans, fraunces, manrope]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: "Expense Tracker App",
  description:
    "Track your expenses, manage budgets, and gain insights into your spending with our intuitive expense tracker.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/daily-view"
      signUpFallbackRedirectUrl="/daily-view"
      afterSignOutUrl="/sign-in"
      appearance={CLERK_APPEARANCE}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          <script
            dangerouslySetInnerHTML={{ __html: VISUAL_VIEWPORT_INLINE_SCRIPT }}
          />
        </head>
        <body className={`${fontVariables} antialiased`}>
          <VisualViewportOffset />
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            disableTransitionOnChange
          >
            {children}
            <Toaster position="top-right" richColors visibleToasts={3} />
          </ThemeProvider>
          <AuthToast />
        </body>
      </html>
    </ClerkProvider>
  );
}
