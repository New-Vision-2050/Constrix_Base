import EmployeeTaskReportPage from "@/modules/hr-reports/employee-tasks";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function Page() {
  return <EmployeeTaskReportPage />;
}

export default withServerPermissionsPage(Page, [
  PERMISSIONS.employeeTask.report.view,
]);
