import HomeStore from "@/modules/stores/home";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function HomeStorePage() {
  return <HomeStore />;
}

export default withServerPermissionsPage(HomeStorePage, [
  PERMISSIONS.ecommerce.dashboard.view,
]);
