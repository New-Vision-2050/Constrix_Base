import WorkPanelSettingsView from "@/modules/work-panel/settings/views/WorkPanelSettingsView";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function WorkPanelSettingsPage() {
  return <WorkPanelSettingsView />;
}

export default withServerPermissionsPage(WorkPanelSettingsPage, [
  [PERMISSIONS.projectType.list, PERMISSIONS.procedureSettings.workPanel.view],
]);
