import type { ProjectMyPermissionFlatItem } from "@/services/api/projects/project-my-permissions/types/response";
import {
  hasAnyProjectPermissionKey,
  hasProjectPermissionKey,
} from "./projectMyPermissions";

export type ProjectSectionAccess = {
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canExport: boolean;
};

type Input = {
  /** Key prefix, e.g. `PROJECT_CONTRACTOR`. */
  section: string;
  /** The user's project permissions; undefined when they have no role in it. */
  flat: ProjectMyPermissionFlatItem[] | undefined;
  isFetched: boolean;
  /** False on contract pages, which span projects and have no project role. */
  isInsideProject: boolean;
  /** Company permissions, used when the user has no role in the project. */
  canViewProjects: boolean;
  canUpdateProjects: boolean;
};

export function resolveProjectSectionAccess({
  section,
  flat,
  isFetched,
  isInsideProject,
  canViewProjects,
  canUpdateProjects,
}: Input): ProjectSectionAccess {
  if (isInsideProject && !isFetched) {
    return {
      canView: true,
      canCreate: false,
      canUpdate: false,
      canDelete: false,
      canExport: false,
    };
  }

  if (!isInsideProject || !flat) {
    return {
      canView: canViewProjects,
      canCreate: canUpdateProjects,
      canUpdate: canUpdateProjects,
      canDelete: canUpdateProjects,
      canExport: canViewProjects,
    };
  }

  return {
    canView: hasAnyProjectPermissionKey(flat, [
      `${section}_LIST`,
      `${section}_VIEW`,
    ]),
    canCreate: hasProjectPermissionKey(flat, `${section}_CREATE`),
    canUpdate: hasProjectPermissionKey(flat, `${section}_UPDATE`),
    canDelete: hasProjectPermissionKey(flat, `${section}_DELETE`),
    canExport: hasProjectPermissionKey(flat, `${section}_EXPORT`),
  };
}
