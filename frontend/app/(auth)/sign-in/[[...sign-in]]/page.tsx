import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <SignIn
      appearance={{
        elements: {
          rootBox: "w-full max-w-sm",
          card: "shadow-card border border-border rounded-3xl",
          headerTitle: "font-display",
          formButtonPrimary:
            "bg-gradient-to-r from-coral-500 to-indigo-500 hover:brightness-105 text-sm normal-case",
          footerActionLink: "text-[#4F46E5] hover:text-[#4338CA]",
        },
      }}
    />
  );
}
