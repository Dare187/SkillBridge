import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { journeySteps } from "@/lib/journey";

const experienceKinds = [
  "Running a family business stall",
  "Organising church or mosque events",
  "Tutoring younger siblings",
  "Fixing phones for neighbours",
  "Managing a football team's group chat",
  "Selling on Instagram",
];

const outcomes = [
  {
    title: "A skills profile you can defend",
    body: "Every skill comes with the evidence from your own story, an explanation and a confidence level. Nothing is invented.",
  },
  {
    title: "Career paths that fit you",
    body: "Recommendations combine what you've shown you can do with how you like to work, and show you exactly what's missing.",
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
    body: "Your work preferences shape which paths we suggest first. They never limit what you're capable of or eligible for.",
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

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 size-[36rem] rounded-full bg-brand-600/30 blur-3xl"
        />
        <Container className="relative grid gap-12 py-20 md:grid-cols-[1.2fr_1fr] md:items-center md:py-28">
          <div>
            <Badge tone="inverse">
              AI-powered career discovery
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              You have more skills than your certificate shows.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-navy-100">
              SkillBridge turns your real-life experience into a clear skills profile, matches it to careers that suit
              how you like to work, and gives you a 90-day plan to get there.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/start" size="lg">
                Start your skills discovery
              </ButtonLink>
              <ButtonLink href="#how-it-works" size="lg" variant="inverse" className="bg-white/10 text-white hover:bg-white/20">
                See how it works
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-navy-100/70">Free · About 15 minutes · No CV needed</p>
          </div>

          <Card className="border-white/10 bg-white/5 text-white shadow-none backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-200">Experience counts, like…</p>
            <ul className="mt-4 space-y-3">
              {experienceKinds.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  <span className="text-navy-50">{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Container>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-16 bg-white py-20">
        <Container>
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-navy-900">How it works</h2>
            <p className="mt-3 text-muted">
              Seven steps from &ldquo;I don&rsquo;t know what I&rsquo;m good at&rdquo; to a plan and portfolio you can act on.
            </p>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {journeySteps.map((step, index) => (
              <li key={step.slug}>
                <Card className="h-full">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 font-semibold text-navy-900">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted">{step.summary}</p>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* What you get */}
      <section id="what-you-get" className="scroll-mt-16 bg-navy-50 py-20">
        <Container>
          <h2 className="text-3xl font-bold tracking-tight text-navy-900">What you walk away with</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {outcomes.map((item) => (
              <Card key={item.title}>
                <h3 className="text-lg font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-muted">{item.body}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Principles */}
      <section id="principles" className="scroll-mt-16 bg-white py-20">
        <Container>
          <h2 className="text-3xl font-bold tracking-tight text-navy-900">Our principles</h2>
          <dl className="mt-10 grid gap-8 md:grid-cols-2">
            {principles.map((item) => (
              <div key={item.title} className="border-l-4 border-brand-500 pl-5">
                <dt className="font-semibold text-navy-900">{item.title}</dt>
                <dd className="mt-1 text-muted">{item.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* CTA */}
      <section className="bg-brand-600 py-16 text-white">
        <Container className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Ready to see what you&rsquo;re already good at?</h2>
            <p className="mt-2 text-brand-100">Start with your story. We&rsquo;ll do the mapping.</p>
          </div>
          <ButtonLink href="/start" size="lg" variant="inverse">
            Get started
          </ButtonLink>
        </Container>
      </section>
    </>
  );
}
