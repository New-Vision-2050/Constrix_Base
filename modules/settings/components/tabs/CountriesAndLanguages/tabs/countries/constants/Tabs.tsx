import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { SystemTab } from "@/modules/settings/types/SystemTab";
import CountriesTabCountriesSettingTab from "../tabs/CountriesSettings";
import UniversitiesSettingTab from "../tabs/UniversitiesSettings";
import AcademicSpecializationsSettingTab from "../tabs/AcademicSpecializations";
import AcademicQualificationsSettingTab from "../tabs/AcademicQualifications";

export const CountriesTabs: SystemTab[] = [
  {
    id: "countries_tabs_countries_settings",
    title: "اعدادات الدول",
    permission: [PERMISSIONS.country.list],
    content: (
      <>
        <CountriesTabCountriesSettingTab />
      </>
    ),
  },
  {
    id: "countries_tabs__universities_settings",
    title: "اعدادات الجامعات",
    permission: [Object.values(PERMISSIONS.academicData)],
    content: (
      <>
        <UniversitiesSettingTab />
      </>
    ),
  },
  {
    id: "countries_tabs_hospitals_settings",
    title: "اعدادات المستشفيات",
    permission: [PERMISSIONS.country.list],
    content: <>اعدادات المستشفيات</>,
  },
  {
    id: "countries_tabs_academic_qualifications_settings",
    title: "المؤهلات الاكاديمية",
    permission: [Object.values(PERMISSIONS.academicData)],
    content: (
      <>
        <AcademicQualificationsSettingTab />
      </>
    ),
  },
  {
    id: "countries_tabs_academic_specializations_settings",
    title: "التخصصات الاكاديمية",
    permission: [Object.values(PERMISSIONS.academicData)],
    content: (
      <>
        <AcademicSpecializationsSettingTab />
      </>
    ),
  },
];
