/**
 * Extracts a displayable message from an API error.
 *
 * The backend's `Json::error` returns `message` as an object
 * (`{ type, code, name, description }`), so passing `response.data.message`
 * straight to a toast renders an object as a React child and crashes the page.
 */
export function resolveApiMessage(error: unknown, fallback: string): string {
  const message = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message.trim();
  if (
    message &&
    typeof message === "object" &&
    "description" in message &&
    typeof (message as { description: unknown }).description === "string"
  ) {
    const description = (message as { description: string }).description.trim();
    if (description) return description;
  }
  return fallback;
}
