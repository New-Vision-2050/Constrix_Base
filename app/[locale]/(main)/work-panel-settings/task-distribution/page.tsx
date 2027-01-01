"use client";

import { useTranslations } from "next-intl";
import { ProceduresSettingsView } from "@/modules/hr-settings/tabs/procedures-settings";
import type { ProceduresSettingsOuterTab } from "@/modules/hr-settings/tabs/procedures-settings/types";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withPermissionsPage from "@/lib/permissions/client/withPermissionsPage";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";

const TASK_DISTRIBUTION_OUTER_TABS: ProceduresSettingsOuterTab[] = [
  {
    id: 0,
    name: "maintenanceEmergencyTasks",
    type: "project_notification_task",
  },
];

function TaskDistributionSettingsPage() {
  const t = useTranslations("WorkPanel");
  const { can } = usePermissions();

  return (
    <div className="px-8 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{t("taskDistributionSettings")}</h1>
      </div>
      <ProceduresSettingsView
        outerTabs={TASK_DISTRIBUTION_OUTER_TABS}
        translationNamespace="hr-settings.proceduresSettings"
        canManage={can(PERMISSIONS.procedureSettings.workPanel.update)}
      />
    </div>
  );
}

export default withPermissionsPage(TaskDistributionSettingsPage, [
  PERMISSIONS.procedureSettings.workPanel.view,
]);
