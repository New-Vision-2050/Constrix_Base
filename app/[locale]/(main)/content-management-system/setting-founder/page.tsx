import SettingFounderModule from "@/modules/content-management-system/setting-founder";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function SettingFounderPage() {
  return <SettingFounderModule />;
}

export default withServerPermissionsPage(SettingFounderPage, [
  Object.values(PERMISSIONS.CMS.founder),
]);
