import { useQuery } from "@tanstack/react-query";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import fetchOrgBranchiesData from "../api/fetch-company-branchies";

export default function useOrgBranchiesData() {
  const { can } = usePermissions();
  const { branch, management } = PERMISSIONS.organization;

  return useQuery({
    enabled: can([branch.view, management.view]),
    queryKey: [`org-branchies-data`],
    queryFn: fetchOrgBranchiesData,
    refetchOnWindowFocus: false, // don't refetch on tab switch
    // refetchOnReconnect: false,   // don't refetch on network reconnect
    // refetchOnMount: false,       // don't refetch when component remounts
  });
}
