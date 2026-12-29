"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";
import { appNav, marketingNav } from "./nav";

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

function DemoBanner() {
  return (
    <div className="print:hidden border-b border-gold/30 bg-gold-100 text-gold-700">
      <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
        <span>
          <strong className="font-semibold">Demo profile:</strong> Tunde is a fictional person. Everything you see is demonstration data.
        </span>
        <form action="/api/demo/exit" method="post">
          <button type="submit" className="font-semibold underline decoration-gold/60 underline-offset-4 hover:decoration-current">
            Leave the demo
          </button>
        </form>
      </Container>
    </div>
  );
}

type Account = { email: string; name: string | null } | null;

/** Who is signed in, read once per page load (signing in or out always reloads the page). */
function useAccount() {
  const [account, setAccount] = useState<Account | undefined>(undefined);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setAccount(d?.user ?? null))
      .catch(() => setAccount(null));
  }, []);
  return account;
}

/** Sign-in link, or the signed-in person's initial leading to My Profile. */
function AccountButton({ account }: { account: Account | undefined }) {
  const path = usePathname();
  if (["/login", "/signup", "/forgot-password", "/reset-password"].includes(path)) return <span aria-hidden />;
  if (account === undefined) return <span className="size-10" aria-hidden />;
  if (!account) {
    return (
      <Link href="/login" className="label-caps whitespace-nowrap px-2 py-2 text-espresso-700 transition-colors hover:text-terracotta-700">
        Sign in
      </Link>
    );
  }
  const initial = (account.name || account.email).trim().charAt(0).toUpperCase();
  return (
    <Link
      href="/profile"
      title={`Signed in as ${account.email}`}
      aria-label={`My account, signed in as ${account.email}`}
      className="flex size-10 items-center justify-center rounded-full border border-line-strong bg-paper font-display text-lg font-semibold text-espresso transition-colors hover:border-terracotta hover:bg-terracotta-50"
    >
      {initial}
    </Link>
  );
}

/** Landing-page menu for phones: the section links and the main call to action. */
function MarketingMenu() {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the menu after navigating
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="marketing-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-espresso transition-colors hover:bg-sand"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      {open ? (
        <div id="marketing-menu" className="absolute inset-x-0 top-full border-b border-line bg-ivory shadow-[var(--shadow-lift)]">
          <Container className="py-4">
            <nav aria-label="Main">
              <ul className="divide-y divide-line">
                {marketingNav.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} onClick={() => setOpen(false)} className="block py-4 font-display text-2xl text-espresso">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <ButtonLink href="/experience" className="mt-4 w-full">
              Discover My Skills
            </ButtonLink>
          </Container>
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const demo = useDemoFlag();
  const account = useAccount();
  const marketing = path === "/";

  return (
    <>
      {demo ? <DemoBanner /> : null}
      <header className="print:hidden sticky top-0 z-40 border-b border-line/80 bg-ivory/90 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/80">
        <Container className="relative flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
          <Logo />
          {marketing ? (
            <>
              <nav aria-label="Main" className="label-caps hidden items-center gap-9 text-espresso-700 md:flex">
                {marketingNav.map((item) => (
                  <Link key={item.href} href={item.href} className="transition-colors hover:text-terracotta-700">
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="flex items-center gap-2">
                <AccountButton account={account} />
                <ButtonLink href="/experience" size="sm">
                  <span className="sm:hidden">Start</span>
                  <span className="hidden sm:inline">Discover My Skills</span>
                </ButtonLink>
                <MarketingMenu />
              </div>
            </>
          ) : (
            <>
              <nav aria-label="App" className="hidden h-full items-stretch gap-6 lg:flex xl:gap-8">
                {appNav.map((item) => {
                  const on = isActive(path, item.match);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "relative flex items-center text-sm transition-colors",
                        // A short terracotta rule under the current page, flush with the header's bottom border.
                        "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors",
                        on ? "font-medium text-espresso after:bg-terracotta" : "text-espresso-700 after:bg-transparent hover:text-espresso hover:after:bg-line-strong",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <AccountButton account={account} />
            </>
          )}
        </Container>
      </header>
      {marketing ? null : (
        <nav
          aria-label="App"
          className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-18px_rgb(64_51_46/0.25)] backdrop-blur lg:hidden"
        >
          <ul className="mx-auto grid max-w-2xl grid-cols-7">
            {appNav.map((item) => {
              const on = isActive(path, item.match);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    aria-label={item.label}
                    className={cn(
                      "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[0.65rem] tracking-[0.02em] transition-colors",
                      on ? "font-semibold text-terracotta-700" : "text-muted hover:text-espresso",
                    )}
                  >
                    {on ? <span className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-terracotta" aria-hidden /> : null}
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
