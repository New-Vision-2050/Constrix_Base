"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  LinearProgress,
  MenuItem,
  Typography,
} from "@mui/material";
import {
  LayoutGrid,
  List,
  EditIcon,
  Trash2,
  Eye,
  MoreVertical,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@/i18n/navigation";
import HeadlessTableLayout from "@/components/headless/table";
import CustomMenu from "@/components/headless/custom-menu";
import DeleteButton from "@/components/shared/delete-button";
import Can from "@/lib/permissions/client/Can";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { useQuery } from "@tanstack/react-query";
import { AllProjectsApi } from "@/services/api/projects/all-projects";
import { ProjectRow, getProjectsColumns } from "./columns";
import { ProjectCard } from "./components/ProjectCard";
import { ProjectFormDrawer } from "./components/ProjectFormDrawer";
import { ProjectFilters } from "./components/ProjectFilters";
import { useProjectFilters } from "./hooks/useProjectFilters";
import { ROUTER } from "@/router";
import StatisticsStoreRow from "@/components/shared/layout/statistics-store";
import { statisticsConfig } from "./components/statistics-config";
import { toast } from "sonner";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { downloadFromResponse } from "@/utils/downloadFromResponse";

const ProjectsTableLayout =
  HeadlessTableLayout<ProjectRow>("all-projects-list");

const PROJECTS_QUERY_KEY = "all-projects-list";

function ProjectsList() {
  const t = useTranslations();
  const tProject = useTranslations("project");
  const { can } = usePermissions();
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(
    null,
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [statisticsRefreshKey, setStatisticsRefreshKey] = useState(0);

  const filterManager = useProjectFilters();

  const params = ProjectsTableLayout.useTableParams({
    initialPage: 1,
    initialLimit: 10,
  });

  const handleEdit = useCallback((projectId: string | number) => {
    setEditingProjectId(String(projectId));
    setDrawerOpen(true);
  }, []);

  const handleDelete = useCallback((projectId: string | number) => {
    setDeletingProjectId(String(projectId));
    setDeleteDialogOpen(true);
  }, []);

  const handleAddNew = useCallback(() => {
    setEditingProjectId(null);
    setDrawerOpen(true);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingProjectId(null);
  }, []);

  const handleProjectSaved = useCallback(() => {
    setStatisticsRefreshKey((prev) => prev + 1);
  }, []);

  const {
    data: queryData,
    isLoading,
    error: tableLoadError,
    refetch: retryTableLoad,
  } = useQuery({
    queryKey: [
      PROJECTS_QUERY_KEY,
      params.page,
      params.limit,
      params.search,
      params.sortBy,
      params.sortOrder,
      filterManager.filters,
    ],
    queryFn: async () => {
      const f = filterManager.filters;
      const response = await AllProjectsApi.list({
        page: params.page,
        per_page: params.limit,
        ...(params.search ? { name: params.search } : {}),
        ...(params.sortBy ? { sort_by: params.sortBy } : {}),
        ...(params.sortOrder ? { sort_order: params.sortOrder } : {}),
        ...(f.status !== "" ? { status: f.status } : {}),
        ...(f.project_type_id ? { project_type_id: f.project_type_id } : {}),
        ...(f.sub_project_type_id
          ? { sub_project_type_id: f.sub_project_type_id }
          : {}),
        ...(f.sub_sub_project_type_id
          ? { sub_sub_project_type_id: f.sub_sub_project_type_id }
          : {}),
        ...(f.manager_id ? { manager_id: f.manager_id } : {}),
        ...(f.branch_id ? { branch_id: f.branch_id } : {}),
        ...(f.project_owner_type
          ? {
              project_owner_type: f.project_owner_type as
                | "company"
                | "individual",
            }
          : {}),
        ...(f.project_owner_id ? { project_owner_id: f.project_owner_id } : {}),
        ...(f.management_id ? { management_id: f.management_id } : {}),
        ...(f.project_tag_id ? { project_tag_id: f.project_tag_id } : {}),
      });

      const payload = response.data.payload ?? [];
      const pagination = response.data.pagination;
      return {
        data: payload as ProjectRow[],
        totalPages: pagination?.last_page ?? 1,
        totalItems: pagination?.result_count ?? payload.length,
      };
    },
  });

  const data = queryData?.data ?? [];
  const totalPages = queryData?.totalPages ?? 1;
  const totalItems = queryData?.totalItems ?? 0;

  // ── Columns ──────────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      ...getProjectsColumns(tProject),
      {
        key: "actions",
        name: tProject("tableActions"),
        sortable: false,
        render: (row: ProjectRow) => (
          <CustomMenu
            renderAnchor={({ onClick }) => (
              // A quiet icon button: a filled pink button on every row made
              // the whole table compete with the page's main action.
              <IconButton
                size="small"
                onClick={onClick}
                aria-label={tProject("tableActions")}
                sx={{ width: 40, height: 40, color: "text.secondary" }}
              >
                <MoreVertical size={18} />
              </IconButton>
            )}
          >
            <Can check={[PERMISSIONS.projectManagement.update]}>
              <MenuItem onClick={() => handleEdit(row.id)}>
                <EditIcon className="w-4 h-4 ml-2" />
                {t("labels.edit")}
              </MenuItem>
            </Can>
            <Can check={[PERMISSIONS.projectManagement.delete]}>
              <MenuItem onClick={() => handleDelete(row.id)}>
                <Trash2 className="w-4 h-4 ml-2" />
                {t("labels.delete")}
              </MenuItem>
            </Can>
            <Can check={[PERMISSIONS.projectManagement.view]}>
              <MenuItem
                component={Link}
                href={ROUTER.PROJECT_DETAILS(String(row.id))}
                locale={locale}
              >
                <Eye className="w-4 h-4 ml-2" />
                {t("labels.show")}
              </MenuItem>
            </Can>
          </CustomMenu>
        ),
      },
    ],
    [t, tProject, handleEdit, handleDelete, locale],
  );

  // ── Table state ──────────────────────────────────────────────────────────
  const state = ProjectsTableLayout.useTableState({
    data,
    columns,
    totalPages,
    totalItems,
    params,
    selectable: true,
    getRowId: (row: ProjectRow) => String(row.id),
    loading: isLoading,
    error: tableLoadError,
    onRetry: () => retryTableLoad(),
    searchable: true,
    exportWithoutSelection: true,
    onExport: can(PERMISSIONS.projectManagement.export)
      ? async (selectedRows) => {
          try {
            downloadFromResponse(
              await AllProjectsApi.export({
                ...(selectedRows.length > 0
                  ? { ids: selectedRows.map((row) => String(row.id)) }
                  : {}),
                ...(params.search ? { name: params.search } : {}),
              }),
              "projects.xlsx",
            );
          } catch {
            toast.error(tProject("workOrdersTab.exportError"));
          }
        }
      : undefined,
  });

  // ── View toggle ──────────────────────────────────────────────────────────
  const viewToggle = (
    <Box sx={{ display: "flex", gap: 0.5 }}>
      <Button
        size="small"
        variant="outlined"
        color={viewMode === "table" ? "primary" : "inherit"}
        aria-pressed={viewMode === "table"}
        onClick={() => setViewMode("table")}
        sx={{
          minWidth: 40,
          height: 40,
          px: 1,
          opacity: viewMode === "table" ? 1 : 0.6,
        }}
      >
        <List size={16} />
      </Button>
      <Button
        size="small"
        variant="outlined"
        color={viewMode === "cards" ? "primary" : "inherit"}
        aria-pressed={viewMode === "cards"}
        onClick={() => setViewMode("cards")}
        sx={{
          minWidth: 40,
          height: 40,
          px: 1,
          opacity: viewMode === "cards" ? 1 : 0.6,
        }}
      >
        <LayoutGrid size={16} />
      </Button>
    </Box>
  );

  const addButton = (
    <Can check={[PERMISSIONS.projectManagement.create]}>
      <Button variant="contained" color="primary" onClick={handleAddNew}>
        {t("project.addProject")}
      </Button>
    </Can>
  );

  return (
    <Box sx={{ py: 3, px: { xs: 0, md: 1 } }}>
      <StatisticsStoreRow
        config={statisticsConfig}
        refreshKey={statisticsRefreshKey}
      />

      <ProjectFilters filterManager={filterManager} />

      {viewMode === "table" ? (
        <ProjectsTableLayout
          filters={
            <ProjectsTableLayout.TopActions
              state={state}
              customActions={
                <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                  {viewToggle}
                  {addButton}
                </Box>
              }
            />
          }
          table={
            <ProjectsTableLayout.Table
              state={state}
              loadingOptions={{ rows: 5 }}
            />
          }
          pagination={<ProjectsTableLayout.Pagination state={state} />}
        />
      ) : (
        /* ── Cards view ─────────────────────────────────────────────────── */
        <Box>
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: 1,
              mb: 2,
            }}
          >
            {viewToggle}
            {addButton}
          </Box>

          {isLoading ? (
            <LinearProgress />
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: 2,
              }}
            >
              {data.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onEdit={() => handleEdit(project.id)}
                  onDelete={() => handleDelete(project.id)}
                  t={t}
                  tProject={tProject}
                  locale={locale}
                />
              ))}
            </Box>
          )}
        </Box>
      )}

      <ProjectFormDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        editingProjectId={editingProjectId}
        queryKey={PROJECTS_QUERY_KEY}
        onSaved={handleProjectSaved}
      />

      {/* ── Delete Confirmation Dialog ─────────────────────────────────────── */}
      <Can check={[PERMISSIONS.projectManagement.delete]}>
        <DeleteButton
          message={t("project.deleteConfirm")}
          onDelete={async () => {
            if (!deletingProjectId) return;
            await AllProjectsApi.delete(deletingProjectId);
            queryClient.invalidateQueries({ queryKey: [PROJECTS_QUERY_KEY] });
            setStatisticsRefreshKey((prev) => prev + 1);
            setDeleteDialogOpen(false);
            setDeletingProjectId(null);
          }}
          open={deleteDialogOpen}
          setOpen={setDeleteDialogOpen}
          translations={{
            deleteSuccess: t("labels.deleteSuccess"),
            deleteError: t("labels.deleteError"),
            deleteCancelled: t("labels.deleteCancelled"),
          }}
        />
      </Can>
    </Box>
  );
}

export default ProjectsList;
