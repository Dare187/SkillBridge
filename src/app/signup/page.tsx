import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthShell eyebrow="Get started" title="Create your free account." intro="It saves your progress, so you can carry on from any phone or laptop.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
