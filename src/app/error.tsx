"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ErrorState } from "@/components/ui/status";

export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <Container className="py-16">
      <ErrorState
        message="Please try again. If it keeps happening, refresh the page."
        action={<Button onClick={() => retry()}>Try again</Button>}
      />
    </Container>
  );
}
