import { ScopedIntlProvider } from "@/i18n/scoped-messages";

// Ships only the translations this section uses (see scripts/generate-message-scopes.mjs).
export default function Layout({ children }: { children: React.ReactNode }) {
  return <ScopedIntlProvider scope="(main)/(program-settings)/users-settings">{children}</ScopedIntlProvider>;
}
