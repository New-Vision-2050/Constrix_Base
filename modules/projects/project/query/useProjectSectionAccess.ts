import { useMemo } from "react";
import { useProject } from "@/modules/all-project/context/ProjectContext";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { useOptionalContractualEngagement } from "@/modules/projects/project/context/ContractualEngagementContext";
import { useProjectMyPermissionsFlat } from "./useProjectMyPermissionsFlat";
import {
  resolveProjectSectionAccess,
  type ProjectSectionAccess,
} from "@/modules/projects/project/utils/projectSectionAccess";
import type { ProjectSection } from "@/modules/projects/project/constants/projectPermissionKeys";

/**
 * What the user may do in one section of the open project. People on the
 * project follow their project role; others follow the company permission for
 * projects, since they have no role in it.
 */
export function useProjectSectionAccess(
  section: ProjectSection,
): ProjectSectionAccess {
  const { projectId } = useProject();
  const engagement = useOptionalContractualEngagement();
  const { can } = usePermissions();
  const { data: flat, isFetched } = useProjectMyPermissionsFlat(projectId);
  const canViewProjects = can(PERMISSIONS.projectManagement.view);
  const canUpdateProjects = can(PERMISSIONS.projectManagement.update);

  return useMemo(
    () =>
      resolveProjectSectionAccess({
        section,
        flat,
        isFetched,
        isInsideProject: !engagement && Boolean(projectId),
        canViewProjects,
        canUpdateProjects,
      }),
    [
      section,
      flat,
      isFetched,
      engagement,
      projectId,
      canViewProjects,
      canUpdateProjects,
    ],
  );
}
