import { apiClient } from "@/config/axios-config";
import { cleanParams, forumClient, readList } from "./client";
import type { EmployeeOption, EmployeePage } from "../types";

type RawRow = Record<string, unknown>;

function readRows(data: unknown): RawRow[] {
  const payload = (data as { payload?: unknown })?.payload;
  if (Array.isArray(payload)) return payload as RawRow[];
  const nested = (data as { data?: unknown })?.data;
  return Array.isArray(nested) ? (nested as RawRow[]) : [];
}

function text(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return String(value);
}

function toEmployee(row: RawRow): EmployeeOption {
  return {
    id: String(row.id ?? row.user_id ?? ""),
    name: String(row.name ?? row.full_name ?? row.id ?? ""),
    email: text(row.email),
    job_title: text(
      row.job_title ?? (row.job_title_name as unknown) ?? row.jobTitle,
    ),
    branch_name: text(
      row.branch_name ?? row.management_name ?? row.department_name,
    ),
    employee_number: text(row.employee_number ?? row.job_number ?? row.code),
    avatar_url: text(row.avatar_url ?? row.image ?? row.avatar) ?? null,
    is_forum_member: row.is_forum_member === true,
    is_forum_admin: row.is_forum_admin === true,
  };
}

/**
 * Employee directory for every picker.
 * The live forum route is `GET /api/v1/forum/employees`. The company-users
 * list is only a fallback.
 */
export async function searchEmployees(params: {
  search?: string;
  branch_id?: string;
  project_id?: string;
  forum_id?: string;
  page?: number;
  per_page?: number;
}): Promise<EmployeePage> {
  const { search, branch_id, project_id, forum_id, page = 1, per_page = 50 } = params;
  const query = cleanParams({ search, branch_id, project_id, forum_id, page, per_page });

  try {
    const response = await forumClient.get("/employees", { params: query });
    const list = readList<EmployeeOption>(response);
    return {
      items: list.items.filter((employee) => employee.id),
      pagination: list.pagination,
    };
  } catch {
    const response = await apiClient.get("/company-users/employees", {
      params: cleanParams({ name: search, branch_id, per_page }),
    });
    const items = readRows(response.data)
      .map(toEmployee)
      .filter((employee) => employee.id);
    return {
      items,
      pagination: {
        page: 1,
        next_page: null,
        last_page: 1,
        result_count: items.length,
      },
    };
  }
}

export type LookupOption = { id: string; name: string };

function toOption(row: RawRow): LookupOption {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? row.title ?? "").trim(),
  };
}

/** Company-structure units (الفروع). */
export async function getBranchOptions(): Promise<LookupOption[]> {
  const response = await apiClient.get("/management_hierarchies/list", {
    params: { type: "branch" },
  });
  return readRows(response.data)
    .map(toOption)
    .filter((option) => option.id && option.name);
}

/** Company-structure managements (الإدارات). */
export async function getManagementOptions(
  branchId?: string,
): Promise<LookupOption[]> {
  const response = await apiClient.get("/management_hierarchies/list", {
    params: cleanParams({ type: "management", branch_id: branchId }),
  });
  return readRows(response.data)
    .map(toOption)
    .filter((option) => option.id && option.name);
}

/** Projects (المشاريع). */
export async function getProjectOptions(): Promise<LookupOption[]> {
  const response = await apiClient.get("/projects", {
    params: { per_page: 100 },
  });
  return readRows(response.data)
    .map(toOption)
    .filter((option) => option.id && option.name);
}
