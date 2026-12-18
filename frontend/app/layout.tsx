import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Providers } from "@/components/providers";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

// Runs before first paint: defaults to dark mode unless the user explicitly chose light.
const themeScript = `(function(){try{var t=localStorage.getItem('aptiv-theme');var d=t!=='light';document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aptiv",
  description:
    "Upload a job description and a batch of CVs. Five AI agents parse, score, verify, and rank every candidate with verbatim evidence.",
  icons: { icon: "/icon" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  openGraph: {
    title: "Aptiv — Multi-Agent CV Screening",
    description:
      "Upload a job description and a batch of CVs. Five AI agents score, verify, and rank candidates with evidence quotes.",
    siteName: "Aptiv",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider afterSignOutUrl="/">
      <html
        lang="en"
        suppressHydrationWarning
        className={`dark ${geist.variable} ${geistMono.variable}`}
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
        <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-foreground/15 selection:text-foreground">
          <ThemeProvider>
            <Providers>
              <ToastProvider>{children}</ToastProvider>
            </Providers>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
