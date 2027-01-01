import React from "react";
import { SystemTab } from "@/modules/settings/types/SystemTab";
import { CircleUser, Inbox, Building, Wallet } from "lucide-react";
import HRSettingsAdvances from "@/modules/hr-settings-advances";
import BackpackIcon from "@/public/icons/backpack";
import HRSettingsAttendanceDeparture from "@/modules/hr-settings-attendance-departure";
import { useTranslations } from "next-intl";
import HRSettingsVacations from "@/modules/hr-settings-vacations";
import HorizontalTabs from "@/components/shared/HorizontalTabs";
import InsuranceCompanyComponent from "@/modules/hr-settings/components/InsuranceCompany";
import ProceduresSettings from "@/modules/hr-settings/tabs/procedures-settings";
import usePermittedTabs from "@/lib/permissions/client/usePermittedTabs";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { VACATION_SETTINGS_PERMISSIONS } from "@/modules/hr-settings/config/permissions";

// ServiceTabs component for sub-tabs inside service
const ServiceTabs: React.FC = () => {
  const t = useTranslations("hr-settings.tabs");

  const serviceTabs = [
    {
      id: "insurance-company",
      title: t("insuranceCompany"),
      icon: <Building />,
      content: <InsuranceCompanyComponent />,
    },

  ];

  return <HorizontalTabs list={serviceTabs} />;
};

// Tabs config for HR settings - this will be used in HRSettingsTabs component
const createHRSettingsTabs = (): SystemTab[] => {
  const t = useTranslations("hr-settings.tabs");

  const tabs: SystemTab[] = [
    {
      id: "employee-positions",
      permission: [Object.values(PERMISSIONS.attendance.settings)],
      title: t("attendance"),
      icon: <Inbox />,
      content: <HRSettingsAttendanceDeparture />,
    },
    {
      id: "vacations",
      permission: [VACATION_SETTINGS_PERMISSIONS],
      title: t("vacations"),
      icon: <Inbox />,
      content: <HRSettingsVacations />,
    },
    {
      id: "advances",
      permission: [PERMISSIONS.advancePolicy.list],
      title: t("advances"),
      icon: <Wallet />,
      content: <HRSettingsAdvances />,
    },
    {
      id: "departments",
      title: t("recruitment"),
      icon: <CircleUser />,
      content: <>{t("recruitment")}</>,
    },
    {
      id: "branches",
      permission: [PERMISSIONS.medicalInsurance.list],
      title: t("service"),
      icon: <BackpackIcon />,
      content: <ServiceTabs />,
    },
    {
      id: "job-titles",
      title: t("contractManagement"),
      content: <>{t("contractManagement")}</>,
    },
    {
      id: "proceduresSettings",
      permission: [PERMISSIONS.procedureSettings.hr.view],
      title: t("proceduresSettings"),
      content: <ProceduresSettings />,
    },
  ];

  return usePermittedTabs(tabs);
};

// Export a function to get the tabs instead of the static array
export { createHRSettingsTabs as HRSettingsTabs };
