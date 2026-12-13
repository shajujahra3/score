const RTL_CHAR_REGEX =
  /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const STRONG_LTR_REGEX = /[A-Za-z]/;

/**
 * Returns true if the text contains Arabic, Persian, Urdu, or Hebrew characters.
 */
export function hasRtlText(text?: string | null): boolean {
  if (!text) return false;
  return RTL_CHAR_REGEX.test(text);
}

/**
 * Automatically determines direction ("rtl" or "ltr") for broadcast titles.
 * If any Arabic/RTL characters are present and either appear first or outnumber Latin letters,
 * returns "rtl" so Arabic titles (e.g. Stadium names, Commentators) align & flow naturally.
 */
export function detectTextDirection(
  ...texts: Array<string | null | undefined>
): "rtl" | "ltr" {
  const combined = texts.filter(Boolean).join(" ").trim();
  if (!combined) return "ltr";

  let rtlCount = 0;
  let ltrCount = 0;
  let firstStrong: "rtl" | "ltr" | null = null;

  for (const ch of combined) {
    if (RTL_CHAR_REGEX.test(ch)) {
      rtlCount += 1;
      if (!firstStrong) firstStrong = "rtl";
    } else if (STRONG_LTR_REGEX.test(ch)) {
      ltrCount += 1;
      if (!firstStrong) firstStrong = "ltr";
    }
  }

  if (rtlCount === 0) return "ltr";
  if (firstStrong === "rtl" || rtlCount >= ltrCount) return "rtl";
  return "ltr";
}
