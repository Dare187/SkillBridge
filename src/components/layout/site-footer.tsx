import { Container } from "@/components/ui/container";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="print:hidden bg-espresso-900 py-12 text-sm text-beige">
      <Container className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
        <div className="space-y-3">
          <Logo inverse />
          <p className="text-taupe">Career discovery, grounded in your own story.</p>
        </div>
        <p className="max-w-md leading-relaxed text-beige/80">
          SkillBridge offers career guidance, not a clinical or scientifically validated assessment. Suggestions are
          based only on what you share with us.
        </p>
        <p className="text-taupe">© SkillBridge</p>
      </Container>
    </footer>
  );
}
