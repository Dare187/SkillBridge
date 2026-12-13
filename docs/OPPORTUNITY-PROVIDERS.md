# Adding a real opportunity provider

Listings come from providers (`src/lib/opportunities/providers.ts`). Today the only one is the
built-in **sample** catalogue: made-up organisations, always labelled "Sample", with no application links.

To add a real source (a partner feed, a jobs board API, a curated sheet):

1. Implement `OpportunityProvider`: `{ id, name, sample: false, list() }`. `list()` returns raw listings.
   Keep API keys on the server (environment variables), never in the browser.
2. Add it to `providers` in `src/lib/server/opportunities-service.ts`. Remove `sampleProvider` there
   once real listings are enough to stand on their own.
3. Each listing must match `listingSchema`. Listings that don't are dropped. Also dropped: duplicates,
   listings past their deadline, and application links that aren't public `https://` addresses.
4. Real listing ids are prefixed with the provider id (`acme-123`), so saved listings stay stable.

Matching, age rules (under-16s see learning and community only; 16–17s see nothing marked 18+),
"why it matches" reasons, search and filters work the same for every provider.
Only sample listings carry the "Sample" label; a real listing shows its provider's apply link.
