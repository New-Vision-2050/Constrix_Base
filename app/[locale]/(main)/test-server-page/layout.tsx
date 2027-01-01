import { notFound } from "next/navigation";
import { ScopedIntlProvider } from "@/i18n/scoped-messages";

// Ships only the translations this section uses (see scripts/generate-message-scopes.mjs).
export default function Layout({ children }: { children: React.ReactNode }) {
  // Component playgrounds for developers; not part of the product.
  if (process.env.NODE_ENV === "production") notFound();
  return <ScopedIntlProvider scope="(main)/test-server-page">{children}</ScopedIntlProvider>;
}
