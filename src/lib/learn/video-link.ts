import type { Video } from "./schema";

/** The address to open, starting at the part that teaches the step. */
export function videoLink(v: Video) {
  if (!v.start) return v.url;
  const url = new URL(v.url);
  url.searchParams.set("t", `${v.start}s`);
  return url.toString();
}

/** 3725 → "1:02:05" */
export function clock(seconds: number) {
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60];
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
