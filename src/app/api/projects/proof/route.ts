import { NextResponse } from "next/server";
import { proofUpdateSchema } from "@/lib/proof/schema";
import { jsonError } from "@/lib/server/http";
import { ProofError, updateProof } from "@/lib/server/proof-service";
import { findProfile } from "@/lib/server/session";

/** Save your own proof for a project. Body: { projectId, status?, note?, link?, uploadIds? }. */
export async function PUT(request: Request) {
  const row = await findProfile();
  if (!row) return jsonError(409, "Please tell us what you've done first.");
  const parsed = proofUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "That proof couldn't be saved. Keep write-ups under 1,500 characters.");
  try {
    return NextResponse.json({ proof: await updateProof(row, parsed.data) });
  } catch (error) {
    if (error instanceof ProofError) return jsonError(error.status, error.message);
    console.error("[proof] unexpected", error);
    return jsonError(500, "Something went wrong. Please try again.");
  }
}
