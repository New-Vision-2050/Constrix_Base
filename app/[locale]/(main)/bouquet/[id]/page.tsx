import Bouquets from "@/modules/bouquet/views";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function BouquetDetailsPage() {
  return <Bouquets />;
}

export default withServerPermissionsPage(BouquetDetailsPage, [
  [PERMISSIONS.package.list, PERMISSIONS.companyAccessProgram.view],
]);
