import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";

const nav = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#what-you-get", label: "What you get" },
  { href: "/#principles", label: "Principles" },
];

export function SiteHeader() {
  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-line/80 bg-ivory/85 backdrop-blur-md">
      <Container className="flex h-18 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="label-caps hidden items-center gap-9 text-espresso-700 md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-espresso">
              {item.label}
            </Link>
          ))}
        </nav>
        <ButtonLink href="/start">Get started</ButtonLink>
      </Container>
    </header>
  );
}
