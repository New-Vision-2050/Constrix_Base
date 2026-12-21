import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ProjectOrderPermitsApi } from "@/services/api/projects/project-order-permits";
import type { ListProjectOrderPermitsParams } from "@/services/api/projects/project-order-permits/types/params";
import type { WorkOrderRow } from "@/modules/projects/project/components/project-tabs/tabs/work-orders/types";
import { mapProjectOrderPermitDto } from "./mapProjectOrderPermit";

export const projectOrderPermitsQueryKey = (
  projectId?: string,
  departmentId?: number,
) => {
  if (projectId && departmentId != null) {
    return ["project-order-permits", projectId, departmentId] as const;
  }
  if (projectId) {
    return ["project-order-permits", projectId] as const;
  }
  return ["project-order-permits"] as const;
};

export type ProjectOrderPermitsPageParams = Pick<
  ListProjectOrderPermitsParams,
  | "page"
  | "per_page"
  | "search"
  | "work_order_type"
  | "location"
  | "contractor"
  | "assigned_from"
  | "assigned_to"
>;

export interface ProjectOrderPermitsPage {
  rows: WorkOrderRow[];
  total: number;
}

/** Server-side paginated + filtered list (one page per request). */
export function useProjectOrderPermits(
  projectId: string | undefined,
  departmentId: number | undefined,
  pageParams: ProjectOrderPermitsPageParams,
) {
  return useQuery({
    queryKey: [
      ...projectOrderPermitsQueryKey(projectId, departmentId),
      "page",
      pageParams,
    ],
    queryFn: async (): Promise<ProjectOrderPermitsPage> => {
      const res = await ProjectOrderPermitsApi.listForProject(projectId!, {
        ...pageParams,
        ...(departmentId != null
          ? { order_permit_department_id: departmentId }
          : {}),
      });
      const payload = res.data?.payload;
      if (!Array.isArray(payload)) {
        return { rows: [], total: 0 };
      }
      return {
        rows: payload.map((item) => mapProjectOrderPermitDto(item)),
        total: res.data?.pagination?.result_count ?? payload.length,
      };
    },
    enabled: !!projectId,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

/** Distinct work order types and contractors for the filter dropdowns. */
export function useProjectOrderPermitFilterOptions(
  projectId: string | undefined,
  departmentId?: number,
) {
  return useQuery({
    queryKey: [
      ...projectOrderPermitsQueryKey(projectId, departmentId),
      "filter-options",
    ],
    queryFn: async () => {
      const res = await ProjectOrderPermitsApi.filterOptions(
        projectId!,
        departmentId != null
          ? { order_permit_department_id: departmentId }
          : undefined,
      );
      return {
        workOrderTypes: res.data?.payload?.work_order_types ?? [],
        contractors: res.data?.payload?.contractors ?? [],
      };
    },
    enabled: !!projectId,
    retry: false,
    staleTime: 60_000,
  });
}
