import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import messageScopes from "@/messages/namespaces.generated.json";

/**
 * Only send the browser the translation namespaces a part of the app uses.
 * Shipping all messages added ~500KB to every page's HTML.
 *
 * The namespace lists come from scripts/generate-message-scopes.mjs, which
 * runs before `npm run dev` and `npm run build`. Server components
 * (getTranslations) still see every message; this only affects what client
 * components get through NextIntlClientProvider.
 */
type MessageScopes = { root: string[]; scopes: Record<string, string[]> };
const scopes = messageScopes as MessageScopes;

/**
 * Entries are "ns" (the whole namespace) or "ns.key" (one second-level key of
 * it, e.g. "project.inbox"). Namespace names never contain dots.
 */
export function pickMessages(all: AbstractIntlMessages, entries: string[]) {
  const out: AbstractIntlMessages = {};
  for (const entry of entries) {
    const dot = entry.indexOf(".");
    if (dot === -1) {
      if (entry in all) out[entry] = all[entry];
      continue;
    }
    const ns = entry.slice(0, dot);
    const key = entry.slice(dot + 1);
    const group = all[ns];
    if (!group || typeof group !== "object" || !(key in group)) continue;
    const target = (out[ns] ??= {}) as AbstractIntlMessages;
    target[key] = group[key];
  }
  return out;
}

/** Messages for everything outside the scoped route folders (layouts, sidebar, header...). */
export async function getRootClientMessages() {
  return pickMessages(await getMessages(), scopes.root);
}

/**
 * Wrap a top-level route folder's layout in this, with the folder's path under
 * app/[locale] as `scope` (e.g. "(main)/projects"). The generator checks the
 * value. A scope it doesn't know gets every message, so nothing goes missing.
 */
export async function ScopedIntlProvider({
  scope,
  children,
}: {
  scope: string;
  children: ReactNode;
}) {
  const all = await getMessages();
  const namespaces = scopes.scopes[scope];
  return (
    <NextIntlClientProvider messages={namespaces ? pickMessages(all, namespaces) : all}>
      {children}
    </NextIntlClientProvider>
  );
}
