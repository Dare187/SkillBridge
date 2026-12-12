import "server-only";
import { NextResponse } from "next/server";
import { baseUrl } from "@/lib/integrations/registry";

/** Redirect back to the Connect step. The target is fixed; nothing from the request decides where we go. */
export function backToConnect(params: Record<string, string>) {
  const url = new URL("/experience", baseUrl() ?? "http://localhost:3000");
  url.search = new URLSearchParams({ step: "connect", ...params }).toString();
  return NextResponse.redirect(url, 303);
}
