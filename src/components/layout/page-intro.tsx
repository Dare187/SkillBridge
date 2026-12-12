import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/card";

/** Consistent page heading block for journey pages. */
export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="max-w-2xl">
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h1 className="mt-4 text-5xl leading-[1.05] sm:text-6xl">{title}</h1>
      {children ? <div className="mt-4 text-lg leading-relaxed text-muted">{children}</div> : null}
    </header>
  );
}
