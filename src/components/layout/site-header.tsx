"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Briefcase, Compass, Hammer, LayoutDashboard, Map, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";

const marketingNav = [
  { href: "/#problem", label: "The problem" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#what-you-get", label: "Why SkillBridge" },
];

/** The seven places in the app. Every item leads to a working page. */
export const appNav: Array<{ href: string; label: string; short: string; icon: LucideIcon; match: string[] }> = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard, match: ["/dashboard", "/report"] },
  { href: "/skills", label: "Discover Skills", short: "Skills", icon: Sparkles, match: ["/skills", "/experience", "/preferences", "/insights"] },
  { href: "/careers", label: "Career Paths", short: "Careers", icon: Compass, match: ["/careers"] },
  { href: "/roadmap", label: "My Roadmap", short: "Roadmap", icon: Map, match: ["/roadmap"] },
  { href: "/proof-of-work", label: "Proof of Work", short: "Proof", icon: Hammer, match: ["/proof-of-work"] },
  { href: "/opportunities", label: "Opportunities", short: "Jobs", icon: Briefcase, match: ["/opportunities"] },
  { href: "/profile", label: "My Profile", short: "Profile", icon: UserRound, match: ["/profile"] },
];

const isActive = (path: string, match: string[]) => match.some((m) => path === m || path.startsWith(`${m}/`));

/** Whether this browser is in the fictional demo profile (a readable flag cookie; the profile cookie itself stays httpOnly). */
function useDemoFlag() {
  const [demo, setDemo] = useState(false);
  const path = usePathname();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read a browser-only value after hydration
    setDemo(document.cookie.split("; ").includes("sb_demo=1"));
  }, [path]);
  return demo;
}

export function SiteHeader() {
  const path = usePathname();
  const demo = useDemoFlag();
  const marketing = path === "/";

  return (
    <>
      {demo ? (
        <div className="print:hidden bg-gold-100 text-gold-700">
          <Container className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span>
              <strong className="font-semibold">Demo profile:</strong> Tunde is a fictional person. Everything you see is demonstration data.
            </span>
            <form action="/api/demo/exit" method="post">
              <button type="submit" className="font-semibold underline underline-offset-4">
                Leave the demo
              </button>
            </form>
          </Container>
        </div>
      ) : null}
      <header className="print:hidden sticky top-0 z-40 border-b border-line/80 bg-ivory/90 backdrop-blur-md">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo />
          {marketing ? (
            <nav aria-label="Main" className="label-caps hidden items-center gap-9 text-espresso-700 md:flex">
              {marketingNav.map((item) => (
                <Link key={item.href} href={item.href} className="transition-colors hover:text-espresso">
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : (
            <nav aria-label="App" className="hidden items-center gap-1 lg:flex">
              {appNav.map((item) => {
                const on = isActive(path, item.match);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded-full px-3 py-2 text-sm transition-colors",
                      on ? "bg-terracotta-50 font-semibold text-terracotta-700" : "text-espresso-700 hover:bg-sand hover:text-espresso",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}
          {marketing ? <ButtonLink href="/experience" className="whitespace-nowrap"><span className="sm:hidden">Start</span><span className="hidden sm:inline">Discover My Skills</span></ButtonLink> : <span className="lg:hidden" />}
        </Container>
      </header>
      {marketing ? null : (
        <nav aria-label="App" className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
          <ul className="grid grid-cols-7">
            {appNav.map((item) => {
              const on = isActive(path, item.match);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    aria-label={item.label}
                    className={cn("flex flex-col items-center gap-0.5 py-2 text-[0.65rem]", on ? "font-semibold text-terracotta-700" : "text-muted")}
                  >
                    <Icon className="size-5" strokeWidth={on ? 2 : 1.6} aria-hidden />
                    {item.short}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}
