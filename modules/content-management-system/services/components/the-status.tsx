"use client";

import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { CompanyDashboardServicesApi } from "@/services/api/company-dashboard/services";
import { useTableReload } from "@/modules/table";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

interface TheStatusProps {
  theStatus: "active" | "inActive";
  id: string;
  field?: "is_active" | "is_featured";
}

export default function TheStatus({ theStatus, id }: TheStatusProps) {
  const t = useTranslations("content-management-system.services");
  const { reloadTable } = useTableReload("service-list-table");
  const { can } = usePermissions();

  const handleToggle = async (checked: boolean) => {
    try {
      // For now, we'll use a generic update endpoint
      // You may need to adjust this based on your API
      await CompanyDashboardServicesApi.status(id, {
        status: checked ? 1 : 0,
      });
      toast.success(t("table.statusUpdated") || "Status updated successfully");
      reloadTable();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(t("table.statusUpdateError") || "Failed to update status");
    }
  };

  return (
    <Switch
      checked={theStatus === "active"}
      disabled={!can([
          PERMISSIONS.CMS.services.activate,
          PERMISSIONS.CMS.services.update,
        ])}
      onCheckedChange={handleToggle}
    />
  );
}
