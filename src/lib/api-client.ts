/** Small browser-side fetch helper with consistent, user-friendly errors. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public issues: Array<{ path: string; message: string }> = [],
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init?.method ?? "GET",
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("We couldn't reach SkillBridge. Check your connection and try again.", 0);
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const err = payload?.error;
    throw new ApiError(err?.message ?? "Something went wrong. Please try again.", res.status, err?.issues ?? []);
  }
  return payload as T;
}
