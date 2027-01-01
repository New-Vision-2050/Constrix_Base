import TabsManager from "@/modules/settings/views/TabsManager";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function SettingsPage() {
  return (
    <div className="px-6">
      <div className="w-full flex items-center">
        <TabsManager />
      </div>
    </div>
  );
}

export default withServerPermissionsPage(SettingsPage, [
  [
    PERMISSIONS.identifier.list,
    PERMISSIONS.loginWay.list,
    PERMISSIONS.driver.view,
    PERMISSIONS.country.list,
    ...Object.values(PERMISSIONS.academicData),
  ],
]);
