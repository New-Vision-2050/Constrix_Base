import StoreSettingsView from "@/modules/stores/settings/(root)/view";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function StoresSettingsPage() {
  return <StoreSettingsView />;
}

export default withServerPermissionsPage(StoresSettingsPage, [
  PERMISSIONS.ecommerce.dashboard.view,
]);
