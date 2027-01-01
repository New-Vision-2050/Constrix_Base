import NewsView from "@/modules/content-management-system/setting-news";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

function SettingNewsPage() {
  return <NewsView />;
}

export default withServerPermissionsPage(SettingNewsPage, [
  Object.values(PERMISSIONS.CMS.news),
]);
