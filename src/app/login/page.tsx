import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in to SkillBridge." intro="Open your skills, career paths and roadmap from any device.">
      <AuthForm mode="login" />
    </AuthShell>
  );
}
