import DocsLibraryModule from "@/modules/docs-library";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function DocsLibraryPage() {
  return <DocsLibraryModule />;
}

export default withServerPermissionsPage(DocsLibraryPage, [
  PERMISSIONS.library.folder.list,
]);
