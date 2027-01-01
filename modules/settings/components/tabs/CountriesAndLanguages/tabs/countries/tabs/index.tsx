"use client";
import HorizontalTabs from "@/components/shared/HorizontalTabs";
import { CountriesTabs } from "../constants/Tabs";
import usePermittedTabs from "@/lib/permissions/client/usePermittedTabs";

export default function CountriesSettingsTab() {
  const tabs = usePermittedTabs(CountriesTabs);

  return <HorizontalTabs list={tabs} />;
}
