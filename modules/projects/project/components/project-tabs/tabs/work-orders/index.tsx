"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useTranslations } from "next-intl";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { FileDownloadOutlined, HistoryOutlined } from "@mui/icons-material";

import { Plus } from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";

import { toast } from "sonner";

import HeadlessTableLayout from "@/components/headless/table";

import CustomMenu from "@/components/headless/custom-menu";

import { useProject } from "@/modules/all-project/context/ProjectContext";

import {
  projectOrderPermitsQueryKey,
  useProjectOrderPermitFilterOptions,
  useProjectOrderPermits,
} from "@/modules/projects/project/query/useProjectOrderPermits";
import { useUpdateOrderPermit } from "@/modules/projects/project/query/useUpdateOrderPermit";

import { ProjectOrderPermitsApi } from "@/services/api/projects/project-order-permits";

import { downloadFromResponse } from "@/utils/downloadFromResponse";

import AddWorkOrderDialog from "./add-work-order/AddWorkOrderDialog";
import { getDrillingValidationErrorKey } from "./drillingValidation";
import {
  PerRowEditablePermitCell,
  type EditablePermitField,
} from "./EditablePermitCell";
import ImportConstructionLogsDialog from "./ImportConstructionLogsDialog";
import {
  extractImportConstructionId,
  getLastImportConstructionId,
  setLastImportConstructionId,
} from "./importConstructionLogStorage";
import NoteLogsEye from "./NoteLogsEye";
import {
  canEditNoteFromDepartments,
  canEditNoteFromPermit,
  NOTE_FROM_DEPARTMENTS_COLUMN,
  NOTE_FROM_PERMIT_COLUMN,
  noteTextDisplaySx,
} from "./noteColumns";
import {
  DEPARTMENTS_TO_PERMIT_NOTE_TYPES,
  PERMIT_TO_DEPARTMENTS_NOTE_TYPES,
} from "./noteLogTypes";

import type { WorkOrderFilters, WorkOrderRow } from "./types";

import {
  EMPTY_WORK_ORDER_FILTERS,
  WORK_ORDER_COLUMN_KEYS,
  type WorkOrderColumnKey,
} from "./types";
import { useProjectSectionAccess } from "@/modules/projects/project/query/useProjectSectionAccess";
import { PROJECT_SECTIONS } from "@/modules/projects/project/constants/projectPermissionKeys";

const EXCEL_FILE_ACCEPT =
  ".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function isExcelFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".xls") ||
    name.endsWith(".xlsx") ||
    file.type === "application/vnd.ms-excel" ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
}
function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";

  const [year, month, day] = isoDate.split("-").map(Number);

  if (!year || !month || !day) return isoDate;

  return `${day}/${month}/${year}`;
}

function formatPrice(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,

    maximumFractionDigits: 2,
  });
}

const WORK_ORDER_DATE_COLUMN_KEYS = new Set<WorkOrderColumnKey>([
  "assignmentDate",
  "consultantAssignmentDate",
  "consultantLastProcedureDate",
  "consultantColumn155EntryDate",
  "contractorLastProcedureDate",
  "contractorColumn155EntryDate",
  "startPermitDate",
  "endPermitDate",
  "lastDateConsultantStatement",
]);

const PERMIT_EDITABLE_COLUMN_KEYS = new Set<WorkOrderColumnKey>([
  "permitStatus",
  "startPermitDate",
  "endPermitDate",
  "noteFromPermitToDepartments",
]);

const NON_PERMIT_COLUMN_KEYS = new Set<WorkOrderColumnKey>([
  "employeeName",
  "completionPhase",
  "phaseStatus",
  "targetDrilling",
  "achievedDrilling",
  "targetExtention",
  "achievedExtention",
  "descriptionDetails",
  "consultantStatement",
  "lastDateConsultantStatement",
  "officialProjectHours",
  "numberOfDaysToAchieveColumn155",
  "percentageTime",
  "percentageAchieveDrilling",
  "percentageAchieveExtention",
]);

const PROJECT_EDITABLE_COLUMN_KEYS = new Set<WorkOrderColumnKey>([
  "employeeName",
  "completionPhase",
  "phaseStatus",
  "targetDrilling",
  "achievedDrilling",
  "targetExtention",
  "achievedExtention",
  "descriptionDetails",
  "consultantStatement",
  "lastDateConsultantStatement",
  "noteFromDepartmentsToPermit",
]);

function renderWorkOrderCell(
  row: WorkOrderRow,

  key: WorkOrderColumnKey,

  emptyDash: string,
) {
  if (key === "actions") {
    return null;
  }

  if (key === "permitStatus") {
    return <span>{row.permitStatusName || emptyDash}</span>;
  }

  if (key === "completionPhase") {
    return <span>{row.completionPhaseName || emptyDash}</span>;
  }

  if (key === "phaseStatus") {
    return <span>{row.phaseStatusName || emptyDash}</span>;
  }

  if (WORK_ORDER_DATE_COLUMN_KEYS.has(key)) {
    const formatted = formatDisplayDate(String(row[key]));

    return <span>{formatted || emptyDash}</span>;
  }

  if (key === "price" || key === "consultantPrice") {
    const amount = row[key];

    if (!amount) {
      return <span>{emptyDash}</span>;
    }

    return <span>{formatPrice(amount)}</span>;
  }

  const value = row[key];

  if (value === null || value === undefined || value === "") {
    return <span>{emptyDash}</span>;
  }

  return <span>{String(value)}</span>;
}

export default function WorkOrdersTab({
  departmentId,
  isEditable = false,
  isProjectEditable = false,
  showExportAllConstructions = false,
}: {
  departmentId?: number;
  isEditable?: boolean;
  isProjectEditable?: boolean;
  showExportAllConstructions?: boolean;
} = {}) {
  const { projectId } = useProject();

  const { canCreate, canUpdate, canExport } = useProjectSectionAccess(
    PROJECT_SECTIONS.workOrder,
  );

  const queryClient = useQueryClient();

  const WorkOrdersTableLayout = useMemo(
    () =>
      HeadlessTableLayout<WorkOrderRow>(
        departmentId != null
          ? `work-orders-dept-${departmentId}`
          : "work-orders",
      ),
    [departmentId],
  );

  const t = useTranslations("project.workOrdersTab");

  const isDepartmentTab = departmentId != null;

  const tFilters = useTranslations("project.workOrdersTab.filters");

  const tTable = useTranslations("project.workOrdersTab.table");

  const tFields = useTranslations("project.workOrdersTab.dialog.fields");

  const tValidation = useTranslations("project.workOrdersTab.validation");

  const emptyDash = t("emptyDash");
  const yesLabel = t("yes");
  const noLabel = t("no");

  const [filters, setFilters] = useState<WorkOrderFilters>(
    EMPTY_WORK_ORDER_FILTERS,
  );

  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [isImporting, setIsImporting] = useState(false);

  const [isDownloadingUdsModel, setIsDownloadingUdsModel] = useState(false);

  const [isExporting, setIsExporting] = useState(false);

  const [isExportingAll, setIsExportingAll] = useState(false);

  const [updateLogsOpen, setUpdateLogsOpen] = useState(false);

  const [lastImportId, setLastImportId] = useState<string | null>(null);

  const importFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLastImportId(getLastImportConstructionId(projectId));
  }, [projectId]);

  const params = WorkOrdersTableLayout.useTableParams({
    initialPage: 1,

    initialLimit: 10,
  });

  // Text filters are debounced so we don't hit the API on every keystroke.
  const [debouncedText, setDebouncedText] = useState({
    workOrderId: "",
    location: "",
  });

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setDebouncedText({
          workOrderId: filters.workOrderId.trim(),
          location: filters.location.trim(),
        }),
      400,
    );
    return () => clearTimeout(timer);
  }, [filters.workOrderId, filters.location]);

  const workOrdersQuery = useProjectOrderPermits(projectId, departmentId, {
    page: params.page,
    per_page: params.limit,
    search: debouncedText.workOrderId,
    location: debouncedText.location,
    work_order_type: filters.workOrderType,
    contractor: filters.contractor,
    assigned_from: filters.assignmentStartDate,
    assigned_to: filters.assignmentEndDate,
  });

  const filterOptionsQuery = useProjectOrderPermitFilterOptions(
    projectId,
    departmentId,
  );

  const validateDrillingField = useCallback(
    (field: EditablePermitField, value: string, row: WorkOrderRow) => {
      if (!isProjectEditable) return null;
      const errorKey = getDrillingValidationErrorKey(field, value, row);
      return errorKey ? tValidation(errorKey) : null;
    },
    [isProjectEditable, tValidation],
  );

  const updatePermitMutation = useUpdateOrderPermit(projectId);

  const handlePermitSave = useCallback(
    (id: string, body: Record<string, unknown>) => {
      if (!projectId) return;
      updatePermitMutation.mutate(
        { id, body },
        {
          onSuccess: (res) => {
            toast.success(res.data?.message ?? t("importSuccess"));
          },
          onError: (err: unknown) => {
            const error = err as { response?: { data?: { message?: string } } };
            toast.error(error?.response?.data?.message ?? t("importError"));
          },
        },
      );
    },
    [projectId, updatePermitMutation, t],
  );

  const workOrderTypeOptions = filterOptionsQuery.data?.workOrderTypes ?? [];

  const contractorOptions = filterOptionsQuery.data?.contractors ?? [];

  const pageData = useMemo(
    () => workOrdersQuery.data?.rows ?? [],
    [workOrdersQuery.data],
  );

  const totalItems = workOrdersQuery.data?.total ?? 0;

  const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));

  const updateFilter = <K extends keyof WorkOrderFilters>(
    key: K,

    value: WorkOrderFilters[K],
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));

    params.setPage(1);
  };

  const columnLabels: Record<
    Exclude<WorkOrderColumnKey, "actions">,
    string
  > = useMemo(
    () => ({
      workOrderId: tFields("workOrderId"),

      workOrderType: tFields("workOrderType"),

      consultantWorkOrderType: tFields("consultantWorkOrderType"),

      departmentName: tFields("departmentName"),

      orderPermitDescription: tFields("orderPermitDescription"),

      orderPermitTypeName: tFields("orderPermitTypeName"),

      udsPeriod: tFields("udsPeriod"),

      assignmentDate: tFields("assignmentDate"),

      contractor: tFields("contractor"),

      management: tFields("management"),

      location: tFields("location"),

      latitude: tFields("latitude"),

      longitude: tFields("longitude"),

      price: tFields("price"),

      executingEntity: tFields("executingEntity"),

      office: tFields("office"),

      consultantCurrentBasket: tFields("consultantCurrentBasket"),

      consultantAssignmentDate: tFields("consultantAssignmentDate"),

      consultantLastProcedureCode: tFields("consultantLastProcedureCode"),

      consultantLastProcedureDate: tFields("consultantLastProcedureDate"),

      consultantColumn155EntryDate: tFields("consultantColumn155EntryDate"),

      contractorLastProcedureCode: tFields("contractorLastProcedureCode"),

      contractorLastProcedureDate: tFields("contractorLastProcedureDate"),

      contractorColumn155EntryDate: tFields("contractorColumn155EntryDate"),

      materialBalanceElecContractor: tFields("materialBalanceElecContractor"),

      contractorWorkOrderStatus: tFields("contractorWorkOrderStatus"),

      contractorBasket: tFields("contractorBasket"),

      consultantPrice: tFields("consultantPrice"),

      permitStatus: tFields("permitStatus"),

      startPermitDate: tFields("startPermitDate"),

      endPermitDate: tFields("endPermitDate"),

      noteFromPermitToDepartments: tFields("noteFromPermitToDepartments"),

      noteFromDepartmentsToPermit: tFields("noteFromDepartmentsToPermit"),

      countOfDaysFromAssignedDate: tFields("countOfDaysFromAssignedDate"),

      evaluationPermitStatus: tFields("evaluationPermitStatus"),

      employeeName: tFields("employeeName"),
      completionPhase: tFields("completionPhase"),
      phaseStatus: tFields("phaseStatus"),
      targetDrilling: tFields("targetDrilling"),
      achievedDrilling: tFields("achievedDrilling"),
      targetExtention: tFields("targetExtention"),
      achievedExtention: tFields("achievedExtention"),
      descriptionDetails: tFields("descriptionDetails"),
      consultantStatement: tFields("consultantStatement"),
      lastDateConsultantStatement: tFields("lastDateConsultantStatement"),
      officialProjectHours: tFields("officialProjectHours"),
      numberOfDaysToAchieveColumn155: tFields("numberOfDaysToAchieveColumn155"),
      percentageTime: tFields("percentageTime"),
      percentageAchieveDrilling: tFields("percentageAchieveDrilling"),
      percentageAchieveExtention: tFields("percentageAchieveExtention"),
    }),

    [tFields],
  );

  const columns = useMemo(
    () =>
      WORK_ORDER_COLUMN_KEYS.filter(
        (key) => !(isEditable && NON_PERMIT_COLUMN_KEYS.has(key)),
      ).map((key) => {
        if (key === "actions") {
          return {
            key,

            name: tTable("actions"),

            sortable: false,

            render: () => (
              <CustomMenu
                renderAnchor={({ onClick }) => (
                  <Button
                    size="small"
                    variant="contained"
                    color="primary"
                    onClick={onClick}
                  >
                    {tTable("action")}
                  </Button>
                )}
              >
                <MenuItem onClick={() => {}}>{tTable("view")}</MenuItem>

                {canUpdate && (
                  <MenuItem onClick={() => {}}>{tTable("edit")}</MenuItem>
                )}
              </CustomMenu>
            ),
          };
        }

        return {
          key,

          name: columnLabels[key],

          sortable: false,

          render: (row: WorkOrderRow) => {
            if (key === NOTE_FROM_PERMIT_COLUMN) {
              return (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 0.5,
                    minWidth: 0,
                  }}
                >
                  {canUpdate && canEditNoteFromPermit(isEditable) ? (
                    <PerRowEditablePermitCell
                      row={row}
                      field={key as EditablePermitField}
                      emptyDash={emptyDash}
                      yesLabel={yesLabel}
                      noLabel={noLabel}
                      onSave={handlePermitSave}
                      validateDrillingField={validateDrillingField}
                    />
                  ) : (
                    <Box component="span" sx={noteTextDisplaySx}>
                      {row.noteFromPermitToDepartments || emptyDash}
                    </Box>
                  )}
                  <NoteLogsEye
                    projectId={projectId}
                    orderPermitId={row.id}
                    emptyDash={emptyDash}
                    noteTypes={PERMIT_TO_DEPARTMENTS_NOTE_TYPES}
                  />
                </Box>
              );
            }

            if (key === NOTE_FROM_DEPARTMENTS_COLUMN) {
              return (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 0.5,
                    minWidth: 0,
                  }}
                >
                  {canUpdate &&
                  canEditNoteFromDepartments(isProjectEditable) ? (
                    <PerRowEditablePermitCell
                      row={row}
                      field={key as EditablePermitField}
                      emptyDash={emptyDash}
                      yesLabel={yesLabel}
                      noLabel={noLabel}
                      onSave={handlePermitSave}
                      validateDrillingField={validateDrillingField}
                    />
                  ) : (
                    <Box component="span" sx={noteTextDisplaySx}>
                      {row.noteFromDepartmentsToPermit || emptyDash}
                    </Box>
                  )}
                  <NoteLogsEye
                    projectId={projectId}
                    orderPermitId={row.id}
                    emptyDash={emptyDash}
                    noteTypes={DEPARTMENTS_TO_PERMIT_NOTE_TYPES}
                  />
                </Box>
              );
            }

            if (
              canUpdate &&
              isEditable &&
              PERMIT_EDITABLE_COLUMN_KEYS.has(key)
            ) {
              return (
                <PerRowEditablePermitCell
                  row={row}
                  field={key as EditablePermitField}
                  emptyDash={emptyDash}
                  yesLabel={yesLabel}
                  noLabel={noLabel}
                  onSave={handlePermitSave}
                  validateDrillingField={validateDrillingField}
                />
              );
            }

            if (
              canUpdate &&
              isProjectEditable &&
              PROJECT_EDITABLE_COLUMN_KEYS.has(key)
            ) {
              return (
                <PerRowEditablePermitCell
                  row={row}
                  field={key as EditablePermitField}
                  emptyDash={emptyDash}
                  yesLabel={yesLabel}
                  noLabel={noLabel}
                  onSave={handlePermitSave}
                  validateDrillingField={validateDrillingField}
                />
              );
            }

            if (key === "permitStatus") {
              return <span>{row.permitStatusName || emptyDash}</span>;
            }

            return renderWorkOrderCell(row, key, emptyDash);
          },
        };
      }),

    [
      columnLabels,
      tTable,
      emptyDash,
      isEditable,
      isProjectEditable,
      canUpdate,
      handlePermitSave,
      validateDrillingField,
      yesLabel,
      noLabel,
    ],
  );

  const handleExport = async () => {
    const exportAllPermits = isEditable && departmentId == null;
    if (!projectId || isExporting) return;
    if (departmentId == null && !exportAllPermits) return;

    setIsExporting(true);
    try {
      const response = await ProjectOrderPermitsApi.exportConstructionData(
        projectId,
        exportAllPermits ? undefined : departmentId,
      );
      downloadFromResponse(response, "construction-data.xlsx");
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message ?? t("exportError"));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAllConstructions = async () => {
    if (!projectId || isExportingAll) return;

    setIsExportingAll(true);
    try {
      const response =
        await ProjectOrderPermitsApi.exportConstructionData(projectId);
      downloadFromResponse(response, "construction-data.xlsx");
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message ?? t("exportError"));
    } finally {
      setIsExportingAll(false);
    }
  };

  const handleRecentlyAdded = () => {
    // TODO: filter recently added work orders when backend is ready
    window.location.reload();
  };

  const state = WorkOrdersTableLayout.useTableState({
    data: pageData,

    columns,

    totalPages,

    totalItems,

    params,

    selectable: true,

    getRowId: (row: WorkOrderRow) => row.id,

    loading: workOrdersQuery.isFetching,
  });

  const handleWorkOrdersCreated = async () => {
    if (!projectId) return;

    await queryClient.invalidateQueries({
      queryKey: ["project-order-permits", projectId],
    });
  };

  const handleImportClick = () => {
    if (isImporting) return;
    importFileInputRef.current?.click();
  };

  const handleImportFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file || !projectId) return;

    if (!isExcelFile(file)) {
      toast.error(t("invalidImportFile"));
      return;
    }

    setIsImporting(true);
    try {
      const res = isDepartmentTab
        ? await ProjectOrderPermitsApi.importOrderPermits(projectId, file)
        : await ProjectOrderPermitsApi.import(projectId, file);

      if (isDepartmentTab) {
        const importId = extractImportConstructionId(res.data);
        if (importId) {
          setLastImportConstructionId(projectId, importId);
          setLastImportId(importId);
        }
      }

      toast.success(res.data?.message ?? t("importSuccess"));
      await queryClient.invalidateQueries({
        queryKey: projectOrderPermitsQueryKey(projectId),
      });
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message ?? t("importError"));
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadUdsModel = async () => {
    if (!projectId || isDownloadingUdsModel) return;

    setIsDownloadingUdsModel(true);
    try {
      const response = isDepartmentTab
        ? await ProjectOrderPermitsApi.downloadOrderPermitTemplate(projectId)
        : await ProjectOrderPermitsApi.downloadUdsModel(projectId);
      downloadFromResponse(
        response,
        isDepartmentTab ? "order-permit-template.xlsx" : "uds-template.xlsx",
      );
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(
        err?.response?.data?.message ??
          t(
            isDepartmentTab
              ? "downloadOrderPermitTemplateError"
              : "downloadUdsModelError",
          ),
      );
    } finally {
      setIsDownloadingUdsModel(false);
    }
  };

  if (!projectId) {
    return null;
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {workOrdersQuery.isError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t("loadError")}
        </Alert>
      ) : null}

      <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderRadius: 2 }}>
        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: 2 }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            {t("filtersTitle")}
          </Typography>

          {showExportAllConstructions && canExport ? (
            <Button
              variant="outlined"
              startIcon={
                isExportingAll ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <FileDownloadOutlined />
                )
              }
              disabled={isExportingAll}
              onClick={() => void handleExportAllConstructions()}
            >
              {t("exportAllConstructions")}
            </Button>
          ) : null}
        </Stack>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              label={tFilters("workOrderId")}
              value={filters.workOrderId}
              onChange={(e) => updateFilter("workOrderId", e.target.value)}
              fullWidth
              size="small"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              label={tFilters("workOrderType")}
              value={filters.workOrderType}
              onChange={(e) => updateFilter("workOrderType", e.target.value)}
              fullWidth
              size="small"
            >
              <MenuItem value="">{t("all")}</MenuItem>

              {workOrderTypeOptions.map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              label={tFilters("location")}
              value={filters.location}
              onChange={(e) => updateFilter("location", e.target.value)}
              fullWidth
              size="small"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              label={tFilters("assignmentStartDate")}
              type="date"
              value={filters.assignmentStartDate}
              onChange={(e) =>
                updateFilter("assignmentStartDate", e.target.value)
              }
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              label={tFilters("assignmentEndDate")}
              type="date"
              value={filters.assignmentEndDate}
              onChange={(e) =>
                updateFilter("assignmentEndDate", e.target.value)
              }
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              label={tFilters("contractor")}
              value={filters.contractor}
              onChange={(e) => updateFilter("contractor", e.target.value)}
              fullWidth
              size="small"
            >
              <MenuItem value="">{t("all")}</MenuItem>

              {contractorOptions.map((contractor) => (
                <MenuItem key={contractor} value={contractor}>
                  {contractor}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      <WorkOrdersTableLayout
        filters={
          <WorkOrdersTableLayout.TopActions
            state={state}
            customActions={
              <Stack direction="row" spacing={1} alignItems="center">
                <input
                  ref={importFileInputRef}
                  type="file"
                  accept={EXCEL_FILE_ACCEPT}
                  hidden
                  onChange={handleImportFileChange}
                />
                {(canCreate || canUpdate) && (
                  <Button
                    variant="outlined"
                    color="info"
                    startIcon={
                      isDownloadingUdsModel ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        <FileDownloadOutlined />
                      )
                    }
                    disabled={isDownloadingUdsModel || isImporting}
                    onClick={() => void handleDownloadUdsModel()}
                  >
                    {t(
                      isDepartmentTab
                        ? "downloadOrderPermitTemplate"
                        : "downloadUdsModel",
                    )}
                  </Button>
                )}
                {(canCreate || canUpdate) && (
                  <Button
                    variant="outlined"
                    color="info"
                    startIcon={
                      isImporting ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        <FileDownloadOutlined />
                      )
                    }
                    disabled={isImporting}
                    onClick={handleImportClick}
                  >
                    {t(
                      isDepartmentTab
                        ? "refreshFromOrderPermitTemplate"
                        : "refreshFromUds",
                    )}
                  </Button>
                )}

                {isDepartmentTab ? (
                  <Button
                    variant="outlined"
                    color="info"
                    startIcon={<HistoryOutlined />}
                    onClick={() => {
                      const storedId =
                        lastImportId ?? getLastImportConstructionId(projectId);
                      setLastImportId(storedId);
                      setUpdateLogsOpen(true);
                    }}
                  >
                    {t("updateLogs.button")}
                  </Button>
                ) : null}

                {canCreate && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<Plus className="w-4 h-4" />}
                    onClick={() => setAddDialogOpen(true)}
                  >
                    {t("addWorkOrder")}
                  </Button>
                )}

                <Button variant="outlined" onClick={handleRecentlyAdded}>
                  {t("recentlyAdded")}
                </Button>

                {canExport && (
                  <Button
                    variant="outlined"
                    startIcon={
                      isExporting ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        <FileDownloadOutlined />
                      )
                    }
                    disabled={isExporting || (!isDepartmentTab && !isEditable)}
                    onClick={() => void handleExport()}
                  >
                    {t("export")}
                  </Button>
                )}
              </Stack>
            }
          />
        }
        table={
          <Box sx={{ overflowX: "auto" }}>
            <WorkOrdersTableLayout.Table
              state={state}
              loadingOptions={{ rows: 8 }}
            />
          </Box>
        }
        pagination={<WorkOrdersTableLayout.Pagination state={state} />}
      />

      <AddWorkOrderDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        onCreated={handleWorkOrdersCreated}
      />

      {isDepartmentTab ? (
        <ImportConstructionLogsDialog
          open={updateLogsOpen}
          onClose={() => setUpdateLogsOpen(false)}
          projectId={projectId}
          importId={lastImportId}
          emptyDash={emptyDash}
        />
      ) : null}
    </Box>
  );
}
