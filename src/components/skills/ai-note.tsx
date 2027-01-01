/** Shown beside every button that sends the person's words to Cloudflare, with a way to say no. */
export function AiNote({ onWithoutAi, dark = false }: { onWithoutAi: () => void; dark?: boolean }) {
  return (
    <p className={dark ? "mt-4 text-xs leading-relaxed text-beige" : "mt-3 text-xs leading-relaxed text-muted"} data-testid="ai-note">
      An AI run by Cloudflare, a US company, will read what you&rsquo;ve shared. We leave out phone numbers, emails and links.{" "}
      <button type="button" onClick={onWithoutAi} className={dark ? "font-semibold text-ivory underline underline-offset-4" : "font-semibold text-terracotta-700 underline underline-offset-4"}>
        Do it without AI
      </button>
    </p>
  );
}
