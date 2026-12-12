import { Container } from "@/components/ui/container";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="bg-navy-950 py-10 text-sm text-navy-100">
      <Container className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Logo inverse />
        <p className="max-w-xl text-navy-100/80">
          SkillBridge offers career guidance, not a clinical or scientifically validated assessment. Suggestions are
          based only on what you share with us.
        </p>
        <p className="text-navy-100/60">© SkillBridge</p>
      </Container>
    </footer>
  );
}
