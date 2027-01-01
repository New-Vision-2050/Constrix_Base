import { SystemTab } from "@/modules/settings/types/SystemTab";
import CountriesSettingsTab from "../tabs/countries/tabs";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import LanguagesSettingsTab from "../tabs/languages";

export const CountriesLanguagesTabs: SystemTab[] = [
  {
    id: "countries_and_languages_tabs_countries",
    title: "الدول",
    content: (
      <>
        <CountriesSettingsTab />
      </>
    ),
  },
  {
    id: "countries_and_languages_tabs_languages",
    title: "اللغات",
    permission: [PERMISSIONS.country.list],
    content: (
      <>
        <LanguagesSettingsTab />
      </>
    ),
  },
  {
    id: "countries_and_languages_tabs_cities",
    title: "المدن",
    permission: [PERMISSIONS.country.list],
    content: <>المدن</>,
  },
  {
    id: "countries_and_languages_tabs_governorates",
    title: "المحافظات",
    permission: [PERMISSIONS.country.list],
    content: <>المحافظات</>,
  },
];
