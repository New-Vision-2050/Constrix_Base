"use client";
import { CountriesLanguagesTabs } from "../constants/Tabs";
import HorizontalTabs from "@/components/shared/HorizontalTabs";
import usePermittedTabs from "@/lib/permissions/client/usePermittedTabs";

export default function CountriesAndLanguagesSettingsTab() {
  const tabs = usePermittedTabs(CountriesLanguagesTabs);

  return <HorizontalTabs list={tabs} />;
}
