export type ActionResult<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function ok<T>(data: T, message?: string): ActionResult<T> { return { ok: true, data, message }; }
export function fail(error: string, fieldErrors?: Record<string, string>): ActionResult<never> { return { ok: false, error, fieldErrors }; }

/** Turns a zod error into a flat field → message map. */
export function zodErrors(err: { issues: { path: (string | number)[]; message: string }[] }) {
  const out: Record<string, string> = {};
  for (const i of err.issues) { const k = i.path.join("."); if (!out[k]) out[k] = i.message; }
  return out;
}
