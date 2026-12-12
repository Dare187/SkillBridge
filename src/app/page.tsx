import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, Eyebrow } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { journeySteps } from "@/lib/journey";

const experienceKinds = [
  "Running a family business stall",
  "Organising faith or community events",
  "Tutoring younger siblings",
  "Fixing phones for neighbours",
  "Managing a team's group chat",
  "Selling on Instagram",
];

// The journey grouped into three phases, so it reads as a path rather than a checklist.
const phases = [
  { name: "Discover", blurb: "Turn your story into evidence.", steps: journeySteps.slice(0, 3) },
  { name: "Decide", blurb: "See where that evidence points.", steps: journeySteps.slice(3, 4) },
  { name: "Develop", blurb: "Close the gap and prove it.", steps: journeySteps.slice(4) },
];

const outcomes = [
  {
    title: "A skills profile you can defend",
    body: "Every skill comes with the evidence from your own story, an explanation and a confidence level. Nothing is invented.",
  },
  {
    title: "Career paths that fit you",
    body: "Recommendations combine what you've shown you can do with how you like to work, and name exactly what's missing.",
  },
  {
    title: "A practical 90-day plan",
    body: "A month of learning, a month of projects and a month of portfolio and applications, tailored to the path you pick.",
  },
  {
    title: "Proof, not just promises",
    body: "Hands-on projects with clear deliverables, so you can show employers what you can do instead of only telling them.",
  },
];

const principles = [
  {
    title: "Your story, not our guesses",
    body: "We only identify skills you have evidence for. If something isn't in your story, we won't claim it.",
  },
  {
    title: "Preferences guide, they don't decide",
    body: "How you like to work shapes which paths we suggest first. It never limits what you're capable of or eligible for.",
  },
  {
    title: "Guidance, not diagnosis",
    body: "The work-preference check is a reflection tool, not a clinical or scientifically validated personality test.",
  },
  {
    title: "Honest about opportunities",
    body: "Sample and demonstration opportunities are always labelled, so you know what's real and verified.",
  },
];

/** A static example of what a SkillBridge result looks like. Clearly labelled as an example. */
function ProfilePreview() {
  return (
    <div className="relative">
      <Card className="relative z-10 p-6 shadow-[var(--shadow-lift)] sm:p-7">
        <div className="flex items-center justify-between">
          <Eyebrow>Example skills profile</Eyebrow>
          <Badge tone="neutral">Sample</Badge>
        </div>

        <blockquote className="mt-5 border-l-2 border-terracotta pl-4 font-display text-lg italic leading-snug text-espresso-700">
          &ldquo;I kept a notebook of daily sales and reordered stock from the market every Friday.&rdquo;
        </blockquote>

        <div className="mt-6 space-y-4">
          {[
            { name: "Inventory management", level: "High confidence", pct: 85 },
            { name: "Record keeping", level: "Medium confidence", pct: 62 },
          ].map((skill) => (
            <div key={skill.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-espresso">{skill.name}</span>
                <span className="text-xs text-sage-700">{skill.level}</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-beige">
                <div className="h-full rounded-full bg-sage" style={{ width: `${skill.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 border-t border-line pt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">90-day roadmap</p>
          <ol className="mt-3 flex items-center gap-2 text-xs font-medium">
            <li className="flex items-center gap-2 text-sage-700">
              <span className="size-2.5 rounded-full bg-sage" aria-hidden /> Learn
            </li>
            <li className="h-px flex-1 bg-line-strong" aria-hidden />
            <li className="flex items-center gap-2 text-terracotta-700">
              <span className="size-2.5 rounded-full bg-terracotta ring-4 ring-terracotta-100" aria-hidden /> Build
            </li>
            <li className="h-px flex-1 bg-line" aria-hidden />
            <li className="flex items-center gap-2 text-muted">
              <span className="size-2.5 rounded-full border border-taupe" aria-hidden /> Apply
            </li>
          </ol>
        </div>
      </Card>
      {/* Soft offset panel behind the card gives depth without decoration. */}
      <div aria-hidden className="absolute inset-0 translate-x-4 translate-y-4 rounded-[var(--radius-card)] bg-beige sm:translate-x-5 sm:translate-y-5" />
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden">
        <Container className="grid gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-20 lg:pb-28">
          <div>
            <Badge tone="gold">Career discovery, powered by AI</Badge>
            <h1 className="mt-6 text-[2.75rem] leading-[1.04] sm:text-6xl lg:text-[4.25rem]">
              You&rsquo;re more <em className="font-normal italic text-terracotta-700">skilled</em> than your
              certificate says.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              SkillBridge turns real-life experience into a clear, evidence-backed skills profile, matches it to careers
              that suit how you like to work, and gives you a 90-day plan to get there.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="/start" size="lg">
                Start your skills discovery
              </ButtonLink>
              <ButtonLink href="#how-it-works" size="lg" variant="secondary">
                See how it works
              </ButtonLink>
            </div>
            <p className="mt-5 text-sm text-muted">Free · About 15 minutes · No CV needed</p>
          </div>

          <div className="max-w-xl pr-4 sm:pr-5">
            <ProfilePreview />
          </div>
        </Container>
      </section>

      {/* Experience counts */}
      <section className="border-y border-line bg-sand/70 py-10">
        <Container className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-10">
          <p className="shrink-0 font-display text-xl text-espresso">Experience that counts here:</p>
          <ul className="flex flex-wrap gap-2.5">
            {experienceKinds.map((item) => (
              <li key={item} className="rounded-full border border-line-strong/70 bg-paper px-4 py-2 text-sm text-espresso-700">
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 py-24">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 text-4xl sm:text-5xl">From &ldquo;I don&rsquo;t know&rdquo; to a plan you can act on.</h2>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {phases.map((phase, p) => {
              const offset = phases.slice(0, p).reduce((n, ph) => n + ph.steps.length, 0);
              return (
                <Card key={phase.name} className="flex flex-col">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-2xl">{phase.name}</h3>
                    <span className="font-display text-sm italic text-taupe-700">Phase {p + 1}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{phase.blurb}</p>
                  <ol className="mt-6 space-y-5 border-t border-line pt-6">
                    {phase.steps.map((step, i) => (
                      <li key={step.slug} className="flex gap-4">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-terracotta/50 font-display text-sm text-terracotta-700">
                          {offset + i + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-espresso">{step.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-muted">{step.summary}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </Card>
              );
            })}
          </div>
        </Container>
      </section>

      {/* What you get */}
      <section id="what-you-get" className="scroll-mt-20 bg-sand py-24">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <Eyebrow>What you walk away with</Eyebrow>
            <h2 className="mt-3 text-4xl sm:text-5xl">Clarity you can show, not just feel.</h2>
            <p className="mt-5 max-w-md leading-relaxed text-muted">
              Every result is built from what you tell us and explained in plain language, so you can talk about it with
              confidence.
            </p>
          </div>
          <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
            {outcomes.map((item, i) => (
              <div key={item.title} className="border-t border-line-strong pt-5">
                <span className="font-display text-sm italic text-terracotta-700">0{i + 1}</span>
                <dt className="mt-2 text-lg font-semibold text-espresso">{item.title}</dt>
                <dd className="mt-2 leading-relaxed text-muted">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Principles */}
      <section id="principles" className="scroll-mt-20 bg-espresso py-24 text-ivory">
        <Container>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">Our principles</p>
            <h2 className="mt-3 text-4xl text-ivory sm:text-5xl">Honest guidance, built on your evidence.</h2>
          </div>
          <dl className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-paper/10 md:grid-cols-2">
            {principles.map((item) => (
              <div key={item.title} className="bg-espresso p-7 sm:p-8">
                <dt className="font-display text-xl text-ivory">{item.title}</dt>
                <dd className="mt-3 leading-relaxed text-beige/85">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* CTA */}
      <section className="bg-terracotta py-20">
        <Container className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl text-espresso-900 sm:text-4xl">Ready to see what you&rsquo;re already good at?</h2>
            <p className="mt-3 text-lg text-espresso-900/80">Start with your story. We&rsquo;ll do the mapping.</p>
          </div>
          <ButtonLink href="/start" size="lg">
            Get started
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
