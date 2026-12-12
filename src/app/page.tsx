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
  { name: "Decide", blurb: "See where that evidence points.", steps: journeySteps.slice(3, 5) },
  { name: "Develop", blurb: "Close the gap and prove it.", steps: journeySteps.slice(5) },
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
    <Card className="p-6 text-left shadow-[var(--shadow-lift)] sm:p-7">
      <div className="flex items-center justify-between">
        <Eyebrow>Example skills profile</Eyebrow>
        <Badge tone="neutral">Sample</Badge>
      </div>

      <blockquote className="mt-5 border-l-2 border-terracotta pl-4 text-[0.95rem] leading-relaxed text-espresso-700">
        &ldquo;I kept a notebook of daily sales and reordered stock from the market every Friday.&rdquo;
      </blockquote>

      <div className="mt-6 space-y-4">
        {[
          { name: "Inventory management", level: "High confidence", pct: 85 },
          { name: "Record keeping", level: "Medium confidence", pct: 62 },
        ].map((skill) => (
          <div key={skill.name}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-espresso">{skill.name}</span>
              <span className="text-xs text-sage-700">{skill.level}</span>
            </div>
            <div className="mt-2 h-1 rounded-full bg-beige">
              <div className="h-full rounded-full bg-sage" style={{ width: `${skill.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Thin line drawing of a bridge: the brand motif inside the hero arch. */
function BridgeMotif() {
  return (
    <svg viewBox="0 0 360 200" className="absolute inset-x-0 bottom-0 w-full" aria-hidden>
      <path d="M0 150 C 90 40, 270 40, 360 150" fill="none" className="stroke-terracotta" strokeWidth="1.5" />
      <path d="M0 165 C 90 70, 270 70, 360 165" fill="none" className="stroke-taupe" strokeWidth="1" />
      {[45, 90, 135, 180, 225, 270, 315].map((x) => {
        const y = 150 - 110 * (1 - ((x - 180) / 180) ** 2) * 0.82;
        return <line key={x} x1={x} x2={x} y1={y} y2={165} className="stroke-taupe" strokeWidth="1" />;
      })}
      <line x1="0" x2="360" y1="165" y2="165" className="stroke-espresso-700" strokeWidth="1" />
      <rect x="0" y="165" width="360" height="35" className="fill-sand" />
    </svg>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero: a centred arch with the headline set across it */}
      <section className="overflow-hidden">
        <Container className="relative pb-24 pt-14 text-center sm:pt-20">
          <p className="label-caps text-terracotta-700">Career discovery, grounded in your story</p>

          <div className="relative mx-auto mt-10 flex justify-center">
            <div className="arch relative h-[360px] w-[260px] overflow-hidden bg-beige sm:h-[480px] sm:w-[350px]">
              <div aria-hidden className="absolute inset-x-6 top-6 bottom-0 arch border border-paper/70" />
              <BridgeMotif />
            </div>

            <h1 className="absolute inset-x-0 top-[38%] -translate-y-1/2 text-[3.1rem] leading-[0.98] sm:text-7xl lg:text-[5.25rem]">
              You&rsquo;re more <span className="text-terracotta-700">skilled</span>
              <br />
              than your certificate says.
            </h1>

            {/* Side notes, like gallery cards either side of the arch (large screens only) */}
            <Card className="absolute bottom-2 left-0 hidden w-64 p-5 text-left lg:block">
              <Eyebrow className="text-muted">From your story</Eyebrow>
              <p className="mt-3 text-sm leading-relaxed text-espresso-700">&ldquo;Organised our youth fellowship&rsquo;s yearly fundraiser.&rdquo;</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="sage">Event planning</Badge>
                <Badge tone="sage">Leadership</Badge>
              </div>
            </Card>
            <Card className="absolute bottom-2 right-0 hidden w-64 p-5 text-left lg:block">
              <Eyebrow className="text-muted">Your 90 days</Eyebrow>
              <ol className="mt-4 space-y-3 text-sm">
                <li className="flex items-center gap-3 text-sage-700">
                  <span className="size-2.5 rounded-full bg-sage" aria-hidden /> Learn the foundations
                </li>
                <li className="flex items-center gap-3 font-medium text-terracotta-700">
                  <span className="size-2.5 rounded-full bg-terracotta ring-4 ring-terracotta-100" aria-hidden /> Build two projects
                </li>
                <li className="flex items-center gap-3 text-muted">
                  <span className="size-2.5 rounded-full border border-taupe-700" aria-hidden /> Apply with proof
                </li>
              </ol>
            </Card>
          </div>

          <p className="mx-auto mt-12 max-w-xl text-lg leading-relaxed text-muted">
            SkillBridge turns real-life experience into an evidence-backed skills profile, matches it to careers that
            suit how you like to work, and gives you a 90-day plan to get there.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href="/start" size="lg">
              Start your skills discovery
            </ButtonLink>
            <ButtonLink href="#how-it-works" size="lg" variant="secondary">
              See how it works
            </ButtonLink>
          </div>
          <p className="mt-5 text-sm text-muted">Free · About 15 minutes · No CV needed</p>
        </Container>
      </section>

      {/* Experience counts */}
      <section className="border-y border-line bg-sand/70 py-12">
        <Container className="text-center">
          <p className="label-caps text-muted">Experience that counts here</p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2.5">
            {experienceKinds.map((item) => (
              <li key={item} className="rounded-full border border-line-strong/70 bg-paper px-4 py-2 text-sm text-espresso-700">
                {item}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Feature band: deep terracotta with an arch-framed example */}
      <section className="bg-terracotta-deep py-24 text-paper">
        <Container className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div className="arch mx-auto w-full max-w-md bg-beige/90 px-6 pb-8 pt-28 sm:px-10 sm:pt-36">
            <ProfilePreview />
          </div>
          <div className="text-center lg:text-left">
            <p className="label-caps text-terracotta-100">Why SkillBridge</p>
            <h2 className="mt-4 text-5xl leading-[1.05] text-paper sm:text-6xl">Built for the skills certificates miss.</h2>
            <p className="mx-auto mt-6 max-w-md leading-relaxed text-paper/90 lg:mx-0">
              Running a stall, organising an event, teaching a sibling: these are real skills. We find them in your own
              words, show you the evidence, and help you turn them into a career.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
              <ButtonLink href="/start" variant="inverse">
                Start your discovery
              </ButtonLink>
              <ButtonLink href="#principles" variant="outlineInverse">
                Our principles
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      {/* How it works: three arch-topped phases */}
      <section id="how-it-works" className="scroll-mt-20 py-28">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">Choose your path, one step at a time.</h2>
          </div>

          <div className="mt-16 grid gap-8 lg:grid-cols-3">
            {phases.map((phase, p) => {
              const offset = phases.slice(0, p).reduce((n, ph) => n + ph.steps.length, 0);
              const tint = ["bg-beige", "bg-terracotta-100", "bg-sage-100"][p];
              return (
                <div key={phase.name} className="flex flex-col">
                  <div className={`arch flex h-56 flex-col items-center justify-end pb-8 text-center ${tint}`}>
                    <span className="label-caps text-muted">Phase {p + 1}</span>
                    <h3 className="mt-2 font-display text-5xl font-normal">{phase.name}</h3>
                  </div>
                  <p className="mt-6 text-center text-sm text-muted">{phase.blurb}</p>
                  <ol className="mt-6 space-y-5 border-t border-line pt-6">
                    {phase.steps.map((step, i) => (
                      <li key={step.slug} className="flex gap-4">
                        <span className="w-7 shrink-0 font-display text-2xl leading-none text-terracotta-700">{offset + i + 1}</span>
                        <div>
                          <p className="font-medium text-espresso">{step.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-muted">{step.summary}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* What you get */}
      <section id="what-you-get" className="scroll-mt-20 bg-sand py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div>
            <Eyebrow>What you walk away with</Eyebrow>
            <h2 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">Clarity you can show, not just feel.</h2>
            <p className="mt-6 max-w-md leading-relaxed text-muted">
              Every result is built from what you tell us and explained in plain language, so you can talk about it with
              confidence.
            </p>
          </div>
          <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
            {outcomes.map((item, i) => (
              <div key={item.title} className="border-t border-line-strong pt-5">
                <span className="font-display text-2xl text-terracotta-700">0{i + 1}</span>
                <dt className="mt-2 text-lg font-medium text-espresso">{item.title}</dt>
                <dd className="mt-2 leading-relaxed text-muted">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* Principles */}
      <section id="principles" className="scroll-mt-20 bg-espresso py-28 text-ivory">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="label-caps text-terracotta">Our principles</p>
            <h2 className="mt-4 text-5xl leading-[1.05] text-ivory sm:text-6xl">Honest guidance, built on your evidence.</h2>
          </div>
          <dl className="mt-16 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-paper/10 md:grid-cols-2">
            {principles.map((item) => (
              <div key={item.title} className="bg-espresso p-8 sm:p-10">
                <dt className="text-lg font-medium text-ivory">{item.title}</dt>
                <dd className="mt-3 leading-relaxed text-beige/85">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* CTA */}
      <section className="bg-beige py-24">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-5xl leading-[1.05] sm:text-6xl">Ready to see what you&rsquo;re already good at?</h2>
          <p className="mt-5 text-lg text-espresso-700">Start with your story. We&rsquo;ll do the mapping.</p>
          <ButtonLink href="/start" size="lg" className="mt-9">
            Get started
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
