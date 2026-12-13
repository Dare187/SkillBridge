import { platformCatalog } from "@/lib/integrations/platforms";
import type { PlatformId } from "@/lib/integrations/types";
import { Notice } from "./status";

export type Withdrawal = { platform: string; at: string } | null | undefined;

export const withdrawnPlatform = (w: NonNullable<Withdrawal>) => platformCatalog[w.platform as PlatformId]?.label ?? "a connected account";

/**
 * Shown where a result was built on a connected account the person has since disconnected (or whose data
 * passed its time limit). "removed": the result is gone until made again. "outdated": it is still shown,
 * with the account's details taken out, but marked out of date.
 */
export function WithdrawnNotice({ withdrawn, what, kind, className }: { withdrawn: Withdrawal; what: string; kind: "removed" | "outdated"; className?: string }) {
  if (!withdrawn) return null;
  const label = withdrawnPlatform(withdrawn);
  return (
    <Notice tone="terracotta" className={className}>
      <p data-testid="withdrawn-notice">
        {kind === "removed"
          ? `Your earlier ${what} used details from ${label}, which is no longer connected, so we removed them. Make them again to get results from what you have now.`
          : `This ${what} was made using details from ${label}, which is no longer connected. We took those details out, and it's out of date until you make a new one.`}
      </p>
    </Notice>
  );
}
