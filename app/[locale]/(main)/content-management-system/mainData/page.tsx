import ContentManagementSystemMainData from "@/modules/content-management-system/mainData";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function ContentManagementSystemMainDataPage() {
  return <ContentManagementSystemMainData />;
}

export default withServerPermissionsPage(ContentManagementSystemMainDataPage, [
  [
    PERMISSIONS.CMS.mainSettings.view,
    PERMISSIONS.CMS.mainSettings.update,
  ],
]);
