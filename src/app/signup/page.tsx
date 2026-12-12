import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthShell eyebrow="Create your account" title="Keep your progress." intro="Save what you discover here so you can come back to it on any phone or laptop. It's free.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
