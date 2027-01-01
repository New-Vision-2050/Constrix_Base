import ChatSettingsTab from "../components/tabs/ChatSettings";
import CountriesAndLanguagesSettingsTab from "../components/tabs/CountriesAndLanguages/tabs";
import IdentifierSettingTab from "../components/tabs/IdentifierSetting";
import SystemRoles from "../components/tabs/system-roles";
import { SystemTab } from "../types/SystemTab";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export const SystemSettingTabs: SystemTab[] = [
  // {
  //   id: "CompanyData",
  //   title: "بيانات الشركة",
  //   content: "بيانات الشركة",
  // },
  {
    id: "SystemRoles",
    title: "ادوار النظام",
    permission: [Object.values(PERMISSIONS.role)],
    content: <SystemRoles />,
  },
  {
    id: "IdentifierSetting",
    title: "اعدادات المعرف",
    permission: [[PERMISSIONS.identifier.list, PERMISSIONS.loginWay.list]],
    content: (
      <>
        <IdentifierSettingTab />
      </>
    ),
  },
  {
    id: "LanguagesAndCountries",
    title: "الدول واللغات",
    permission: [
      [PERMISSIONS.country.list, ...Object.values(PERMISSIONS.academicData)],
    ],
    content: (
      <>
        <CountriesAndLanguagesSettingsTab />
      </>
    ),
  },
  {
    id: "ChatSettings",
    title: "اعدادات المراسلات",
    permission: [PERMISSIONS.driver.view],
    content: (
      <>
        <ChatSettingsTab />
      </>
    ),
  },
  // {
  //   id: "StorageSettings",
  //   title: "اعدادات التخزين",
  //   content: "اعدادات التخزين",
  // },
  // {
  //   id: "CompanyTypes",
  //   title: "انواع الشركات",
  //   content: "انواع الشركات",
  // },
  // {
  //   id: "AppAndWebsiteSettings",
  //   title: "اعدادات الموقع والتطبيقات",
  //   content: "اعدادات الموقع والتطبيقات",
  // },
];
