import ActivitiesLogsModule from "@/modules/activities-logs";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function ActivitiesLogsPage() {
  return <ActivitiesLogsModule />;
}

export default withServerPermissionsPage(ActivitiesLogsPage, [
  PERMISSIONS.activityLogs.list,
]);
