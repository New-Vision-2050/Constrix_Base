import { useQuery } from "@tanstack/react-query";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import GetAdditionalConstraints from "../api/get-additional-constraints";

export default function useAdditionalConstraints(userId: string) {
  const { can } = usePermissions();
  const allowed = can([
    PERMISSIONS.attendance.settings.view,
    PERMISSIONS.profile.employmentInfo.view,
    PERMISSIONS.profile.employmentInfo.update,
  ]);

  return useQuery({
    queryKey: ["user-additional-constraints", userId],
    queryFn: () => GetAdditionalConstraints(userId),
    enabled: Boolean(userId) && allowed,
  });
}
