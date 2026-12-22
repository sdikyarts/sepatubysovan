/**
 * Loose email check shared by the sign-in, sign-up and staff forms: one "@", something before
 * it, and a dot inside the domain, with no spaces. Written without a regex so long input can't
 * trigger slow backtracking; the auth service does the real verification.
 */
export function isEmail(value: string) {
  if (/\s/.test(value)) return false;
  const at = value.indexOf("@");
  if (at < 1 || at !== value.lastIndexOf("@")) return false;
  const domain = value.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  return dot > 0 && dot < domain.length - 1;
}
