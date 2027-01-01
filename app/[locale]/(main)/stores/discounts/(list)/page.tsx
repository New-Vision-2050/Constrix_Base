import ListDiscountsView from "@/modules/stores/discounts/list/view";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function DiscountsListPage() {
  return <ListDiscountsView />;
}

export default withServerPermissionsPage(DiscountsListPage, [
  PERMISSIONS.ecommerce.coupon.list,
]);
