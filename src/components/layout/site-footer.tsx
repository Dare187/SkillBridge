import Link from "next/link";
import { Container } from "@/components/ui/container";
import { Logo } from "./logo";
import { appNav, marketingNav } from "./nav";

const linkClass = "text-beige/80 transition-colors hover:text-paper";

export function SiteFooter() {
  return (
    <footer className="print:hidden bg-espresso-900 pb-safe-nav pt-14 text-sm text-beige">
      <Container>
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr] md:gap-12">
          <div className="space-y-4">
            <Logo inverse />
            <p className="font-display text-xl italic text-taupe">Discover the skills you already have.</p>
          </div>

          <nav aria-label="Your journey">
            <p className="label-caps text-taupe">Your journey</p>
            <ul className="mt-4 space-y-2.5">
              {appNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="About SkillBridge">
            <p className="label-caps text-taupe">SkillBridge</p>
            <ul className="mt-4 space-y-2.5">
              {marketingNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/demo" className={linkClass}>
                  Try the demo journey
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-paper/10 pt-6 md:flex-row md:items-start md:justify-between">
          <p className="max-w-xl leading-relaxed text-beige/80">
            SkillBridge offers career guidance, not a clinical or scientifically validated assessment. Suggestions are
            based only on what you share with us.
          </p>
          <p className="text-taupe">© SkillBridge</p>
        </div>
      </Container>
    </footer>
  );
}
