import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, Eyebrow } from "@/components/ui/card";
import { Container } from "@/components/ui/container";

const examples = [
  { did: "Sells phones on WhatsApp", skills: ["Sales", "Customer relationships"] },
  { did: "Designs flyers for church", skills: ["Graphic design", "Communication"] },
  { did: "Makes TikTok videos", skills: ["Content creation", "Video editing"] },
  { did: "Organises school events", skills: ["Event coordination", "Planning"] },
  { did: "Helps classmates with hard topics", skills: ["Teaching", "Explaining ideas"] },
  { did: "Builds websites as a hobby", skills: ["Software development"] },
];

const howItWorks = [
  { title: "Tell us what you have done", body: "Tap the activities you've tried. No long forms." },
  { title: "Discover your hidden skills", body: "AI turns your answers into skills, each with evidence." },
  { title: "Explore suitable career paths", body: "Two or three realistic options, with what's missing." },
  { title: "Build practical proof", body: "A step-by-step roadmap and projects that show what you can do." },
  { title: "Connect to opportunities", body: "Internships, jobs, training, mentors and community networks." },
];

const differentiators = [
  { title: "Skills beyond qualifications", body: "We look at side businesses, church and community work, hobbies and projects, not just certificates." },
  { title: "Every skill has evidence", body: "Each skill shows where it came from, how confident we are, and whether it's shown, self-reported or a guess. You confirm it." },
  { title: "Personal careers and roadmaps", body: "Career paths with a clear reason, an explained fit estimate, the gaps to close and a roadmap with direct links to lessons." },
  { title: "A proof-of-work builder", body: "Practical projects with steps, deliverables and a place to submit your evidence." },
  { title: "Real opportunities", body: "Opportunities matched to your skills and interests, with why each one fits. Sample listings are always labelled." },
];

const audiences = ["Students", "Graduates still looking", "Self-taught creators and coders", "Traders and side-hustlers", "Volunteers and church workers", "People changing direction"];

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
      <section className="overflow-hidden">
        <Container className="relative pb-20 pt-12 text-center sm:pt-16">
          <p className="label-caps text-terracotta-700">Talent discovery for Nigerian youth</p>
          <h1 className="mx-auto mt-6 max-w-5xl text-[2.5rem] leading-[1.05] sm:text-6xl lg:text-[4.4rem]">
            Discover the skills you <span className="text-terracotta-700">already have.</span>
            <br />
            Build the future you deserve.
          </h1>
          <div className="relative mx-auto mt-10 flex justify-center">
            <div className="arch relative h-[220px] w-[170px] overflow-hidden bg-beige sm:h-[280px] sm:w-[220px]">
              <div aria-hidden className="absolute inset-x-5 top-5 bottom-0 arch border border-paper/70" />
              <BridgeMotif />
            </div>
            <Card className="absolute bottom-2 left-[6%] hidden w-64 p-5 text-left lg:block">
              <Eyebrow className="text-muted">You told us</Eyebrow>
              <p className="mt-3 text-sm leading-relaxed text-espresso-700">&ldquo;I design flyers for my church.&rdquo;</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="sage">Graphic design</Badge>
                <Badge tone="gold">Self-reported</Badge>
              </div>
            </Card>
            <Card className="absolute bottom-2 right-[6%] hidden w-64 p-5 text-left lg:block">
              <Eyebrow className="text-muted">Your roadmap</Eyebrow>
              <ol className="mt-4 space-y-3 text-sm">
                <li className="flex items-center gap-3 text-sage-700"><span className="size-2.5 rounded-full bg-sage" aria-hidden /> Learn</li>
                <li className="flex items-center gap-3 font-medium text-terracotta-700"><span className="size-2.5 rounded-full bg-terracotta ring-4 ring-terracotta-100" aria-hidden /> Build proof</li>
                <li className="flex items-center gap-3 text-muted"><span className="size-2.5 rounded-full border border-taupe-700" aria-hidden /> Demonstrate</li>
              </ol>
            </Card>
          </div>
          <p className="mx-auto mt-10 max-w-xl text-lg leading-relaxed text-muted">
            Your abilities go beyond your certificates. Discover what you can do, understand where your skills can take
            you and build proof of your potential.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href="/experience" size="lg">
              Discover My Skills
            </ButtonLink>
            <ButtonLink href="/opportunities" size="lg" variant="secondary">
              Explore Opportunities
            </ButtonLink>
          </div>
          <p className="mt-5 text-sm text-muted">
            Free · About 10 minutes · No CV needed ·{" "}
            <a href="/demo" className="font-semibold text-terracotta-700 underline-offset-4 hover:underline">
              Watch Tunde&rsquo;s demo journey
            </a>
          </p>
        </Container>
      </section>

      <section id="problem" className="scroll-mt-20 border-y border-line bg-sand/70 py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>The problem</Eyebrow>
            <h2 className="mt-4 text-4xl leading-[1.05] sm:text-5xl">Real skills that certificates don&rsquo;t show.</h2>
            <p className="mt-5 leading-relaxed text-muted">
              Many people build valuable skills through informal work, hobbies, volunteering and everyday responsibility,
              but can&rsquo;t name them or prove them to an employer.
            </p>
          </div>
          <ul className="mx-auto mt-12 grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {examples.map((e) => (
              <li key={e.did} className="rounded-[var(--radius-card)] border border-line bg-paper p-5">
                <p className="text-sm text-espresso-700">&ldquo;{e.did}&rdquo;</p>
                <p className="mt-3 flex flex-wrap gap-2">
                  {e.skills.map((s) => (
                    <Badge key={s} tone="sage">{s}</Badge>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="how-it-works" className="scroll-mt-20 py-24">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow>How SkillBridge works</Eyebrow>
            <h2 className="mt-4 text-4xl leading-[1.05] sm:text-5xl">Five steps from experience to opportunity.</h2>
          </div>
          <ol className="mt-14 grid gap-6 md:grid-cols-5">
            {howItWorks.map((step, i) => (
              <li key={step.title} className="flex flex-col items-center text-center">
                <span className="arch flex h-24 w-20 items-end justify-center bg-terracotta-100 pb-3 font-display text-4xl text-terracotta-700">{i + 1}</span>
                <p className="mt-4 font-medium text-espresso">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section id="what-you-get" className="scroll-mt-20 bg-terracotta-deep py-24 text-paper">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="label-caps text-terracotta-100">What makes SkillBridge different</p>
            <h2 className="mt-4 text-4xl leading-[1.05] text-paper sm:text-5xl">Five things we never compromise on.</h2>
          </div>
          <dl className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-paper/15 md:grid-cols-5">
            {differentiators.map((d, i) => (
              <div key={d.title} className="bg-terracotta-deep p-6">
                <span className="font-display text-3xl text-terracotta-100">0{i + 1}</span>
                <dt className="mt-2 font-medium text-paper">{d.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-paper/85">{d.body}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <section id="principles" className="scroll-mt-20 py-24">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <Eyebrow>Who it&rsquo;s for</Eyebrow>
            <h2 className="mt-4 text-4xl leading-[1.05] sm:text-5xl">Built for people whose talent isn&rsquo;t on paper yet.</h2>
            <p className="mt-5 max-w-md leading-relaxed text-muted">
              Nigerian youths, students, graduates, self-taught people and anyone with informal experience. Organisations,
              churches and schools can use it to see what their people can do.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2.5">
            {audiences.map((a) => (
              <li key={a} className="rounded-full border border-line-strong/70 bg-paper px-4 py-2 text-sm text-espresso-700">{a}</li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-espresso py-20 text-ivory">
        <Container className="text-center">
          <h2 className="mx-auto max-w-2xl text-4xl leading-[1.05] text-ivory sm:text-5xl">See what you&rsquo;re already good at.</h2>
          <p className="mt-4 text-beige">Tap a few activities. We&rsquo;ll show you the skills, the evidence and where they can take you.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/experience" size="lg" variant="inverse">
              Discover My Skills
            </ButtonLink>
            <ButtonLink href="/demo" size="lg" variant="outlineInverse">
              Try the demo journey
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
