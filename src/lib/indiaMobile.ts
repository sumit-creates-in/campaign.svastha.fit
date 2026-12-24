/**
 * What someone typed or their phone filled in, for a box that already shows +91.
 *
 * Phones fill in the full number ("+91 98765 43210"). Keeping only the first ten digits turned that into
 * 9198765432: a number that looks right and belongs to somebody else (first Rs 399 buyer, 23 Dec 2026).
 * So the country code and any leading zeros come off first. An eleventh digit typed by mistake stays visible,
 * and the form then says "needs 10 digits" instead of quietly dropping it.
 */
export function indiaMobile(raw: string): string {
  let d = raw.replace(/\D/g, "").replace(/^0+/, "");
  while (d.length >= 12 && d.startsWith("91")) d = d.slice(2).replace(/^0+/, "");
  return d.slice(0, 12);
}
