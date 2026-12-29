import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, Hammer, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PageIntro } from "@/components/layout/page-intro";

export const metadata: Metadata = { title: "Where do you want to start?" };

const phases = [
  { name: "Discover", icon: Sparkles, who: "I'm not sure what I'm good at", what: "Tell us what you've done and find the skills in it.", action: "Find my skills", href: "/experience" },
  { name: "Build", icon: Hammer, who: "I want to learn a new skill", what: "Pick a tech skill set and follow it step by step.", action: "Choose a skill set", href: "/roadmap" },
  { name: "Become", icon: Briefcase, who: "I have skills and want work", what: "Tell us your skills and see the opportunities that fit.", action: "Find opportunities", href: "/opportunities" },
];

/** The first page after signing up or in: three ways into SkillBridge, in any order. */
export default function StartPage() {
  return (
    <Container className="py-12 sm:py-16">
      <PageIntro eyebrow="Welcome" title="Where do you want to start?">
        Pick one. You can switch at any time.
      </PageIntro>
      <ul className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
        {phases.map(({ name, icon: Icon, who, what, action, href }) => (
          <li key={name}>
            <Link
              href={href}
              data-phase={name.toLowerCase()}
              className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-paper p-6 shadow-[var(--shadow-soft)] transition-[box-shadow,border-color] hover:border-terracotta hover:shadow-[var(--shadow-lift)] sm:p-8"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-terracotta-50 text-terracotta-700">
                <Icon className="size-6" aria-hidden />
              </span>
              <h2 className="mt-5 font-display text-4xl text-espresso">{name}</h2>
              <p className="mt-3 font-semibold text-espresso">{who}</p>
              <p className="mt-1 text-espresso-700">{what}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 font-semibold text-terracotta-700 underline-offset-4 group-hover:underline">
                {action} <ArrowRight className="size-4" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-espresso-700">
        Been here before?{" "}
        <Link href="/dashboard" className="font-semibold text-terracotta-700 underline underline-offset-4">
          Go to my dashboard
        </Link>
      </p>
      <p className="mt-6 max-w-2xl text-sm text-muted">We only use what you tell us. Please don&rsquo;t share private details like your address, ID numbers or health information.</p>
    </Container>
  );
}
