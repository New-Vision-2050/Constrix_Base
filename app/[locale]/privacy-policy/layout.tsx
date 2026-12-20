import PrivacyPolicyLayout from "@/modules/legal/components/privacy-policy-layout";
import { getTranslations } from "next-intl/server";
import { ScopedIntlProvider } from "@/i18n/scoped-messages";

export default async function PrivacyPolicyRouteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const t = await getTranslations("PrivacyPolicy");

  return (
    <ScopedIntlProvider scope="privacy-policy">
      <PrivacyPolicyLayout pageTitle={t("title")}>
        {children}
      </PrivacyPolicyLayout>
    </ScopedIntlProvider>
  );
}
