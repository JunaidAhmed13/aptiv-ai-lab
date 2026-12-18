"use client";

import { SignIn } from "@clerk/nextjs";
import { useTheme } from "@/components/theme-provider";

export default function SignInPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <SignIn
      appearance={{
        variables: {
          colorBackground: isDark ? "#111111" : "#FFFFFF",
          colorForeground: isDark ? "#FAFAFA" : "#0A0A0A",
          colorMuted: isDark ? "#171717" : "#F2F2F3",
          colorMutedForeground: isDark ? "#8C8C93" : "#63636B",
          colorInput: isDark ? "#171717" : "#FFFFFF",
          colorInputForeground: isDark ? "#FAFAFA" : "#0A0A0A",
          colorBorder: isDark ? "rgba(255,255,255,0.08)" : "rgba(10,10,10,0.08)",
          colorNeutral: isDark ? "#FAFAFA" : "#0A0A0A",
          colorPrimary: isDark ? "#FAFAFA" : "#0A0A0A",
          colorPrimaryForeground: isDark ? "#0A0A0A" : "#FAFAFA",
          colorDanger: isDark ? "#F08A86" : "#B91C1C",
          colorSuccess: isDark ? "#86D6AC" : "#166534",
          colorWarning: isDark ? "#E2C275" : "#92400E",
          colorRing: isDark ? "rgba(255,255,255,0.2)" : "rgba(10,10,10,0.16)",
          colorShadow: isDark ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.06)",
          borderRadius: "0.5rem",
          fontWeight: { normal: 400, medium: 500, semibold: 600, bold: 600 },
        },
        elements: {
          rootBox: "w-full max-w-[400px]",
          cardBox: "w-full shadow-none",
          card: "rounded-xl border border-border bg-surface shadow-soft dark:shadow-none",
          headerTitle: "font-sans font-medium tracking-[-0.02em] text-foreground",
          headerSubtitle: "text-foreground-secondary",
          socialButtonsBlockButton:
            "rounded-lg border border-border bg-surface-muted text-foreground hover:border-border-strong hover:bg-surface-elevated",
          formFieldLabel: "text-[13px] font-medium text-foreground",
          formFieldInput:
            "rounded-lg border border-border bg-surface-muted text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:ring-0",
          formButtonPrimary:
            "btn-ai-hover rounded-lg bg-primary text-primary-foreground text-sm font-medium normal-case shadow-none hover:opacity-[0.94]",
          footer: "border-t border-border bg-surface",
          footerActionText: "text-muted-foreground",
          footerActionLink: "font-medium text-foreground hover:underline",
          dividerLine: "bg-border",
          dividerText: "text-xs text-muted-foreground",
          identityPreviewEditButton: "text-foreground-secondary hover:text-foreground",
        },
      }}
    />
  );
}
