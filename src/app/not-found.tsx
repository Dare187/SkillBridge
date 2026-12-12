import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-bold text-navy-900">We couldn&rsquo;t find that page</h1>
      <ButtonLink href="/" className="mt-8">
        Go home
      </ButtonLink>
    </Container>
  );
}
