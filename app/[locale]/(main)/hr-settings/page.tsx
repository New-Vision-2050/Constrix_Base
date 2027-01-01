import HRSettingsContent from "@/modules/hr-settings";
import { HR_SETTINGS_PERMISSIONS } from "@/modules/hr-settings/config/permissions";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

export default withServerPermissionsPage(
  function HRSettingsPage() {
    return <HRSettingsContent />;
  },
  [HR_SETTINGS_PERMISSIONS]
);
