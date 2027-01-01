import { redirect } from "@i18n/navigation";
import { getLocale } from "next-intl/server";

export default async function ContentManagementSystemPage() {
  redirect({ href: "/content-management-system/main-settings", locale: await getLocale() });
}
