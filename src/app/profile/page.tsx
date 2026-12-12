import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";
import { ProfileSettings } from "@/components/profile/profile-settings";

export const metadata: Metadata = { title: "My Profile" };

export default function ProfilePage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageIntro eyebrow="My Profile" title="Your details and your data.">
        Edit what you told us, manage connected accounts and files, or delete everything. You stay in control of what SkillBridge keeps.
      </PageIntro>
      <div className="mt-12">
        <ProfileSettings />
      </div>
    </Container>
  );
}
