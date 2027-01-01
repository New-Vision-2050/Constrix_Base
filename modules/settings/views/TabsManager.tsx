"use client";
import HorizontalTabs from "@/components/shared/HorizontalTabs";
import usePermittedTabs from "@/lib/permissions/client/usePermittedTabs";
import { SystemSettingTabs } from "../constants/Tabs";

export default function TabsManager() {
  const tabs = usePermittedTabs(SystemSettingTabs);

  return <HorizontalTabs list={tabs} />;
}
