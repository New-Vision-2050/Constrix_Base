import { UserAttendanceStatusKey } from "@/services/api/user-attendance";
import { toIntlLocale } from "@/lib/intl-locale";

const STATUS_TRANSLATION_KEYS: Record<UserAttendanceStatusKey, string> = {
  present: "present",
  absent: "absent",
  late: "late",
  leave: "leave",
  off: "holiday",
  required: "required",
  on_task: "onTask",
};

export function getLocalizedStatusLabel(
  statusKey: UserAttendanceStatusKey,
  apiStatus: string,
  locale: string,
  translate: (key: string) => string,
) {
  if (locale === "ar") return apiStatus;

  const key = STATUS_TRANSLATION_KEYS[statusKey];
  // Fall back to the API-provided label for any status the frontend
  // doesn't have a local translation for (keeps rendering dynamic).
  return key ? translate(key) : apiStatus;
}

export function formatFullDate(date: Date, locale: string) {
  const formatted = new Intl.DateTimeFormat(toIntlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return localizeWesternDigits(formatted, locale);
}

const EASTERN_ARABIC_DIGITS = [
  "٠",
  "١",
  "٢",
  "٣",
  "٤",
  "٥",
  "٦",
  "٧",
  "٨",
  "٩",
];

/**
 * The app shows Western digits (0-9) in every language, so this converts any
 * Eastern Arabic digits back to Western ones. Kept under its old name so the
 * existing call sites stay as they are.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function localizeWesternDigits(value: string, _locale?: string) {
  return value.replace(/[٠-٩]/g, (digit) =>
    String(EASTERN_ARABIC_DIGITS.indexOf(digit)),
  );
}

export function formatLocalizedNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
) {
  const formatted = new Intl.NumberFormat(toIntlLocale(locale), options).format(value);

  return localizeWesternDigits(formatted, locale);
}

export function formatLocalizedValue(
  value: string | number,
  locale: string,
) {
  if (typeof value === "number") {
    return formatLocalizedNumber(value, locale);
  }

  return localizeWesternDigits(value, locale);
}

export function formatElapsedDurationLabel(
  totalMinutes: number,
  hoursShort: string,
) {
  const hours = Math.floor(Math.max(0, totalMinutes) / 60);
  const minutes = Math.max(0, totalMinutes) % 60;
  const time = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;

  return `${time} ${hoursShort}`;
}
