import { formatDate } from "../utils/format";
import { toIntlLocale } from "@/lib/intl-locale";

/** Time of day for a message sent today, otherwise the calendar date. */
export function formatChatTime(
  value: string | null | undefined,
  locale: string,
) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (!sameDay) return formatDate(value, locale);

  return new Intl.DateTimeFormat(toIntlLocale(locale) === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    hour: "numeric",
    minute: "2-digit",
    numberingSystem: locale === "ar" ? "arab" : "latn",
  }).format(date);
}

export function isSameDay(a: string, b: string) {
  const left = new Date(a);
  const right = new Date(b);
  return left.toDateString() === right.toDateString();
}

export function isToday(value: string) {
  return new Date(value).toDateString() === new Date().toDateString();
}
