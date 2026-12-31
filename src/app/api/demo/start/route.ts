import { NextResponse } from "next/server";
import { tundeProfile } from "@/lib/demo/tunde";
import { startDemoProfile } from "@/lib/server/session";

/** Start the fictional Tunde journey. Only his answers are prepared; every result is generated live by the app. */
export async function POST(request: Request) {
  const t = tundeProfile();
  await startDemoProfile({ about: t.about, activities: t.activities, experience: t.experience, preferenceAnswers: t.preferenceAnswers, preferenceResult: t.preferenceResult });
  return NextResponse.redirect(new URL("/dashboard", request.url), 303);
}
