// Request state is in memory only. Supabase enforces the real delivery limits.
export type MailKind = "signup" | "recovery";
export const validAddress = (s: string) =>
  s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const normalizeCode = (s: string) => s.trim().replace(/[\s-]/g, "");
export const validCode = (s: string) => /^\d{6,10}$/.test(normalizeCode(s));
export function requestWindow() {
  const timers = new Map<string, number>();
  const key = (kind: MailKind, email: string) =>
    kind + "|" + email.trim().toLowerCase();
  function remaining(kind: MailKind, email: string, now = Date.now()) {
    const deadline = timers.get(key(kind, email)) ?? 0;
    return Math.max(0, Math.ceil((deadline - now) / 1000));
  }
  function start(kind: MailKind, email: string, now = Date.now()) {
    timers.forEach((until, id) => {
      if (until <= now) timers.delete(id);
    });
    if (timers.size >= 32) timers.delete(timers.keys().next().value!);
    timers.set(key(kind, email), now + 60000);
  }
  return { start, remaining };
}
export const delivery = requestWindow();
export function deliveryError(error: unknown) {
  const { code, status, message } =
    (error as { code?: string; status?: number; message?: string }) || {};
  if (
    code === "email_address_not_authorized" ||
    /email address not authorized/i.test(message ?? "")
  )
    return {
      message:
        "The email service currently accepts team addresses only. Contact SkillBOX support to enable delivery to your address.",
      limited: false,
    };
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    status === 429
  )
    return {
      message:
        "Too many email requests. Check spam and use the newest email. If none arrives, wait before requesting another.",
      limited: true,
    };
  if (
    code === "otp_expired" ||
    code === "otp_disabled" ||
    code === "invalid_otp"
  )
    return {
      message:
        "This code is invalid or expired. Use the newest email or request another.",
      limited: false,
    };
  if (code === "email_address_invalid" || code === "validation_failed")
    return {
      message: "Check your email address and try again.",
      limited: false,
    };
  if (code === "weak_password")
    return {
      message: "Choose a stronger password with at least eight characters.",
      limited: false,
    };
  if (code === "captcha_failed")
    return {
      message:
        "The verification check failed. Try again later or contact SkillBOX support.",
      limited: false,
    };
  if (
    status === 0 ||
    /network request failed|failed to fetch/i.test(message ?? "")
  )
    return {
      message:
        "Couldn’t reach SkillBOX. Check your connection before trying again.",
      limited: false,
    };
  return {
    message:
      "We couldn’t complete this email request. Check your details. If it continues, contact SkillBOX support.",
    limited: false,
  };
}
