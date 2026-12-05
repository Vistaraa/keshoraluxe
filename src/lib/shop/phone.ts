/** Normalises an Indian mobile number to +91XXXXXXXXXX, or null if invalid. */
export function normalisePhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

/** +919876543210 → +91 98765 43210 */
export function formatPhone(p: string) {
  const m = p.match(/^\+91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : p;
}

/** +919876543210 → ••••••3210 */
export function maskPhone(p: string) {
  return `••••••${p.slice(-4)}`;
}
