import { isAuthError, type AuthError } from "@supabase/supabase-js";

/*
 * Plain-language messages for auth errors. Messages never confirm whether an email address has an account
 * (sign-in failures read the same either way), and the raw error is never logged.
 */
const MESSAGES: Partial<Record<string, string>> = {
  invalid_credentials: "That email and password don't match. Check for typos, or reset your password.",
  current_password_mismatch: "Your current password isn't right.",
  current_password_required: "Enter your current password.",
  email_not_confirmed: "Please confirm your email first. We can send the link again.",
  weak_password: "Choose a stronger password: at least 8 characters, with letters and numbers.",
  same_password: "Your new password needs to be different from your current one.",
  over_email_send_rate_limit: "We've sent a few emails already. Please wait a minute and try again.",
  over_request_rate_limit: "Too many attempts. Take a short break and try again in a few minutes.",
  otp_expired: "This link or code has expired. Request a new one below.",
  flow_state_expired: "That sign-in took too long. Please try again.",
  flow_state_not_found: "That link was opened in a different browser. Please try again from here.",
  bad_code_verifier: "That link was opened in a different browser. Please try again from here.",
  reauthentication_needed: "For your security, confirm it's you with the code we just emailed.",
  reauthentication_not_valid: "That code isn't right or has expired. Request a new one.",
  user_banned: "This account is unavailable. Contact us if you think that's a mistake.",
  signup_disabled: "New accounts aren't open right now. Please try again later.",
  email_address_invalid: "That email address doesn't look right.",
  email_address_not_authorized: "We can't send email to that address yet. Please contact us.",
  validation_failed: "Something in the form isn't quite right. Please check it and try again.",
  session_not_found: "You've been signed out. Please sign in again.",
  session_expired: "Your session expired. Please sign in again.",
  user_not_found: "We couldn't find that account. It may have been deleted.",
  provider_disabled: "That sign-in option isn't available right now.",
  captcha_failed: "We couldn't verify you're human. Please try again.",
};

export function authMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isAuthError(error)) {
    const code = (error as AuthError).code;
    if (code && MESSAGES[code]) return MESSAGES[code]!;
    if (error.status === 429) return MESSAGES.over_request_rate_limit!;
    if (/current password/i.test(error.message)) return "Your current password isn't right.";
    if (/password/i.test(error.message) && /(weak|characters|contain)/i.test(error.message)) return MESSAGES.weak_password!;
  }
  if (error instanceof TypeError) return "We couldn't reach MIMO. Check your connection and try again.";
  return fallback;
}

export function authCode(error: unknown): string | undefined {
  return isAuthError(error) ? (error as AuthError).code : undefined;
}

/* ---------- input validation (the server checks again; this is for fast, friendly feedback) ---------- */

export function checkEmail(email: string): string | null {
  const e = email.trim();
  if (!e) return "Enter your email address.";
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return "That email address doesn't look right.";
  return null;
}

export function passwordRules(pw: string) {
  return [
    { ok: pw.length >= 8, label: "At least 8 characters" },
    { ok: /[a-z]/i.test(pw), label: "A letter" },
    { ok: /\d/.test(pw), label: "A number" },
  ];
}

export function checkPassword(pw: string): string | null {
  if (!pw) return "Choose a password.";
  if (pw.length > 72) return "Passwords can be up to 72 characters.";
  if (passwordRules(pw).some((r) => !r.ok)) return "Use at least 8 characters, with letters and numbers.";
  return null;
}

export function checkDisplayName(name: string): string | null {
  const n = name.trim();
  if (!n) return "Enter a name, or leave it as it was.";
  if (n.length > 60) return "Names can be up to 60 characters.";
  return null;
}
