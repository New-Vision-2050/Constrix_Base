"use client";
import TabsGroup from "@/components/shared/TabsGroup";
import { Tab } from "@/types/Tab";
import { Sheet, Table2, Settings, FileCog, Database } from "lucide-react";
import TableStructure from "./main-table/TableStructure";
import SubTables from "./sub-tables/SubTable";
import MainTableContent from "./main-table/MainTableContent";
import MainTableSettings from "./main-table/MainTableSettings";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

type PermittedTab = Tab & { permission: string[] };

export const MainTables: PermittedTab[] = [
  {
    label: "هيكل الجدول",
    icon: <Database size={18} />,
    value: "structural-table",
    component: <TableStructure />,
    permission: [PERMISSIONS.user.list],
  },
  {
    label: "محتويات الجدول",
    icon: <FileCog size={18} />,
    value: "table-content",
    component: <MainTableContent />,
    permission: [PERMISSIONS.subEntity.update],
  },
  {
    label: "اعدادات الجدول",
    icon: <Settings size={18} />,
    value: "table-settings",
    component: <MainTableSettings />,
    permission: [PERMISSIONS.subEntity.update],
  },
];

/** Every permission that opens something on this page. */
export const USERS_SETTINGS_PERMISSIONS = [
  ...Object.values(PERMISSIONS.subEntity),
  ...MainTables.flatMap((tab) => tab.permission),
];

function MainTableTabs() {
  const { can } = usePermissions();
  const tabs = MainTables.filter((tab) => can(tab.permission));
  return (
    <TabsGroup
      tabs={tabs}
      defaultValue={tabs[0]?.value}
      variant="secondary"
      tabsListClassNames="justify-start gap-20"
    />
  );
}

export const UsersSettingsTab: PermittedTab[] = [
  {
    label: "الجدول الرئيسي",
    icon: <Table2 size={18} />,
    value: "main",
    component: <MainTableTabs />,
    permission: MainTables.flatMap((tab) => tab.permission),
  },
  {
    label: "الجداول الفرعية",
    icon: <Sheet size={18} />,
    value: "not-main",
    component: <SubTables />,
    permission: [PERMISSIONS.subEntity.list],
  },
];


export function UsersSettingsTabs() {
  const { can } = usePermissions();
  const tabs = UsersSettingsTab.filter((tab) => can(tab.permission));
  return (
    <TabsGroup
      tabs={tabs}
      defaultValue={tabs[0]?.value}
      variant="primary"
      tabsListClassNames="justify-start gap-10"
    />
  );
}
