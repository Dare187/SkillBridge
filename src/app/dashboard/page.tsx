import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = { title: "Your SkillBridge Profile" };

export default function DashboardPage() {
  return (
    <Container className="py-12 sm:py-16">
      <DashboardView />
    </Container>
  );
}
