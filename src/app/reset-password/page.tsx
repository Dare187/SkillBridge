import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthShell eyebrow="Almost there" title="Choose a new password." intro="You'll be signed out on every device, then you can sign in again.">
      <ResetForm />
    </AuthShell>
  );
}
