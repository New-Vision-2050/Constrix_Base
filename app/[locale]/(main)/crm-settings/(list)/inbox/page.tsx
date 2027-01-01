import CrmInboxView from "@/modules/crm-settings/inbox/views/CrmInboxView";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function CrmInboxPage() {
  return <CrmInboxView />;
}

export default withServerPermissionsPage(CrmInboxPage, [
  PERMISSIONS.clientRequest.list,
]);
