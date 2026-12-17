/**
 * The app shows Western digits (0-9) in both languages, so numbers, dates and
 * times look the same everywhere. Pass the next-intl locale through this
 * before handing it to Intl / toLocale*String.
 */
export function toIntlLocale(locale: string | undefined): string | undefined {
  if (!locale) return locale;
  return locale.startsWith("ar") && !locale.includes("-u-")
    ? `${locale}-u-nu-latn`
    : locale;
}
