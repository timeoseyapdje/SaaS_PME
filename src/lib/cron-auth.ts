// Vercel Cron sends "Authorization: Bearer <CRON_SECRET>"; the ?secret= form is kept for manual calls.
// Without a configured secret every call is refused, otherwise an unset variable would match a missing one.
export function isAuthorizedCronRequest(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;

  const header = request.headers.get("authorization");
  if (header === `Bearer ${expected}`) return true;

  return new URL(request.url).searchParams.get("secret") === expected;
}
