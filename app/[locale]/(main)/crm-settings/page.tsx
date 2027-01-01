import CRMSettingsView from "@/modules/crm-settings";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function CRMSettings() {
  return <CRMSettingsView />;
}

export default withServerPermissionsPage(CRMSettings, [
  [
    PERMISSIONS.crm.settings.update,
    PERMISSIONS.crm.termSettings.view,
    PERMISSIONS.crm.serviceSettings.view,
    PERMISSIONS.procedureSettings.crm.view,
  ],
]);
