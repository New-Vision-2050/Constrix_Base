import { UsersSettingsTabs } from "@/modules/program-settings/users-settings/components/Tabs";
import React from "react";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

export default withServerPermissionsPage(
  function UsersSettingsPage() {
    return (
      <div className="px-8 space-y-7">
        <UsersSettingsTabs />
      </div>
    );
  },
  [Object.values(PERMISSIONS.subEntity)]
);
