export const PASSWORD_RULE = "Password minimal 8 karakter, kombinasi huruf dan angka.";

/** What's wrong with a new password, or "" when it's fine. Used by register and password reset. */
export function passwordProblem(password: string, confirm: string) {
  if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) return PASSWORD_RULE;
  if (password !== confirm) return "Konfirmasi password tidak sama.";
  return "";
}
