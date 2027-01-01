import OurServicesModule from "@/modules/content-management-system/our-services";
import { CompanyDashboardOurServicesApi } from "@/services/api/company-dashboard/our-services";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

async function OurServicesPage() {
  const { data } = await CompanyDashboardOurServicesApi.getCurrent();
  const initialData = data?.payload;
  return <OurServicesModule initialData={initialData} />;
}

export default withServerPermissionsPage(OurServicesPage, [
  [PERMISSIONS.CMS.ourServices.view, PERMISSIONS.CMS.ourServices.update],
]);
