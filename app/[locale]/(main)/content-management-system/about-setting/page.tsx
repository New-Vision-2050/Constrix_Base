import AboutSettingView from "@/modules/content-management-system/about-setting";
import { CompanyDashboardAboutApi } from "@/services/api/company-dashboard/about";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

async function AboutSettingPage() {
    const aboutUsData = await CompanyDashboardAboutApi.getCurrent();
    return (
        <AboutSettingView initialData={aboutUsData.data?.payload ?? null} />
    );
}

export default withServerPermissionsPage(AboutSettingPage, [
  [
    PERMISSIONS.CMS.aboutSetting.view,
    PERMISSIONS.CMS.aboutSetting.update,
  ],
]);
