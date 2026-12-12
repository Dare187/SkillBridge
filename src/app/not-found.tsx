import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="py-28 text-center">
      <p className="font-display text-lg italic text-terracotta-700">404</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">We couldn&rsquo;t find that page.</h1>
      <ButtonLink href="/" className="mt-10">
        Go home
      </ButtonLink>
    </Container>
  );
}
