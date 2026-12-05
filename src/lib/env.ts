/**
 * Development test modes (OTP shown on screen, built-in test payments). They are
 * ignored on the live Vercel deployment even if the variables are left set by mistake.
 */
export function testModeEnabled(name: "OTP_TEST_MODE" | "PAYMENTS_TEST_MODE") {
  return process.env[name] === "1" && process.env.VERCEL_ENV !== "production";
}
