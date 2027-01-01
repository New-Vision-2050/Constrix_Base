"use client";

import { useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ExternalLink,
  EyeIcon,
  Filter,
  History,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import { alpha } from "@mui/material/styles";
import { useTranslations } from "next-intl";
import HeadlessTableLayout from "@/components/headless/table";
import CustomMenu from "@/components/headless/custom-menu";
import { useProject } from "@/modules/all-project/context/ProjectContext";
import { useProjectRequirements } from "@/modules/projects/project/query/useProjectRequirements";
import RequirementStatsCards from "./RequirementStatsCards";
import SubmissionStatusBadge from "./SubmissionStatusBadge";
import AddDocumentRequirementDialog from "./AddDocumentRequirementDialog";
import UploadRequirementFilesDialog from "./UploadRequirementFilesDialog";
import SubmissionHistoryDialog from "./SubmissionHistoryDialog";
import LatestSubmissionPreview from "./LatestSubmissionPreview";
import type { DocumentRequirementRow } from "../types";
import { mapRequirementsSummaryToStats } from "@/modules/projects/project/query/mapRequirementsSummary";
import { getUploadDisabledReasonKey } from "../utils/uploadStatus";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

const TableLayout = HeadlessTableLayout<DocumentRequirementRow>(
  "document-requirements-table",
);

const filterSx = {
  flex: 1,
  minWidth: 170,
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    bgcolor: "background.paper",
    transition: "all 0.2s ease",
    "&:hover fieldset": {
      borderColor: "primary.main",
    },
    "&.Mui-focused fieldset": {
      borderWidth: "1px",
    },
  },
} as const;

function CompletionCell({ percent }: { percent: number }) {
  const color =
    percent >= 70 ? "#22C55E" : percent >= 40 ? "#F59E0B" : "#EF4444";

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1.25,
        px: 1.25,
        py: 0.5,
        borderRadius: "999px",
        bgcolor: `${color}14`,
        border: "1px solid",
        borderColor: `${color}33`,
      }}
    >
      <Typography
        component="span"
        sx={{ fontWeight: 700, color, fontSize: "0.8125rem" }}
      >
        {percent}%
      </Typography>
      <Box sx={{ position: "relative", display: "inline-flex" }}>
        <CircularProgress
          variant="determinate"
          value={100}
          size={20}
          thickness={5}
          sx={{ color: `${color}22`, position: "absolute" }}
        />
        <CircularProgress
          variant="determinate"
          value={percent}
          size={20}
          thickness={5}
          sx={{ color }}
        />
      </Box>
    </Box>
  );
}

export default function DocumentRequirementsTable() {
  const t = useTranslations("project.documentRequirements");
  const { projectId } = useProject();
  const { can } = usePermissions();

  const [filterSpecialization, setFilterSpecialization] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterPhase, setFilterPhase] = useState("");
  const [filterEntity, setFilterEntity] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [uploadRequirement, setUploadRequirement] =
    useState<DocumentRequirementRow | null>(null);
  const [historyRequirement, setHistoryRequirement] =
    useState<DocumentRequirementRow | null>(null);

  const params = TableLayout.useTableParams({
    initialPage: 1,
    initialLimit: 10,
  });

  const requirementsQuery = useProjectRequirements({
    projectId,
    page: params.page,
    perPage: params.limit,
  });

  const rows = requirementsQuery.data?.data ?? [];
  const totalItems = requirementsQuery.data?.totalItems ?? 0;
  const totalPages = Math.max(1, requirementsQuery.data?.totalPages ?? 1);
  const stats =
    requirementsQuery.data?.stats ?? mapRequirementsSummaryToStats(null);

  const specializations = useMemo(
    () => Array.from(new Set(rows.map((r) => r.specialization))),
    [rows],
  );
  const documentTypes = useMemo(
    () => Array.from(new Set(rows.map((r) => r.documentType))),
    [rows],
  );
  const phases = useMemo(
    () => Array.from(new Set(rows.map((r) => r.phase))),
    [rows],
  );
  const entities = useMemo(
    () =>
      Array.from(
        new Set(rows.flatMap((r) => [r.sendingEntity, r.reviewingEntity])),
      ),
    [rows],
  );

  const data = useMemo(() => {
    const search = params.search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterSpecialization && row.specialization !== filterSpecialization) {
        return false;
      }
      if (filterType && row.documentType !== filterType) return false;
      if (filterPhase && row.phase !== filterPhase) return false;
      if (
        filterEntity &&
        row.sendingEntity !== filterEntity &&
        row.reviewingEntity !== filterEntity
      ) {
        return false;
      }
      if (!search) return true;
      return (
        row.requirementCode.toLowerCase().includes(search) ||
        row.requiredDocumentName.toLowerCase().includes(search) ||
        row.document.toLowerCase().includes(search) ||
        row.documentType.toLowerCase().includes(search) ||
        row.linkedDocument.toLowerCase().includes(search)
      );
    });
  }, [
    filterSpecialization,
    filterType,
    filterPhase,
    filterEntity,
    params.search,
    rows,
  ]);

  const clearFilters = () => {
    setFilterSpecialization("");
    setFilterType("");
    setFilterPhase("");
    setFilterEntity("");
    params.setSearch("");
    params.setPage(1);
  };

  const columns = useMemo(
    () => [
      {
        key: "requirementCode",
        name: t("requirementCode"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <span>{row.requirementCode}</span>
        ),
      },
      {
        key: "requiredDocumentName",
        name: t("requiredDocumentName"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <span>{row.requiredDocumentName}</span>
        ),
      },
      {
        key: "document",
        name: t("document"),
        sortable: false,
        render: (row: DocumentRequirementRow) => <span>{row.document}</span>,
      },
      {
        key: "documentType",
        name: t("documentType"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <Typography
            component="span"
            sx={{ color: "#38BDF8", fontWeight: 500 }}
          >
            {row.documentType}
          </Typography>
        ),
      },
      {
        key: "specialization",
        name: t("specialization"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <span>{row.specialization}</span>
        ),
      },
      {
        key: "phase",
        name: t("phase"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <Typography
            component="span"
            sx={{ color: "hsl(var(--success))", fontWeight: 500 }}
          >
            {row.phase}
          </Typography>
        ),
      },
      {
        key: "sendingEntity",
        name: t("sendingEntity"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <Typography
            component="span"
            sx={{ color: "#38BDF8", fontWeight: 500 }}
          >
            {row.sendingEntity}
          </Typography>
        ),
      },
      {
        key: "reviewingEntity",
        name: t("reviewingEntity"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <Typography
            component="span"
            sx={{ color: "#A78BFA", fontWeight: 500 }}
          >
            {row.reviewingEntity}
          </Typography>
        ),
      },
      {
        key: "frequency",
        name: t("frequency"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <span>{row.frequency === "once" ? t("once") : row.frequency}</span>
        ),
      },
      {
        key: "submissionStatus",
        name: t("submissionStatus"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <SubmissionStatusBadge status={row.submissionStatus} />
        ),
      },
      {
        key: "linkedDocument",
        name: t("linkedDocument"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <Box sx={{ minWidth: 0, maxWidth: 280 }}>
            {/* <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                color: "text.primary",
                maxWidth: "100%",
              }}
            >
              <Typography
                component="span"
                noWrap
                sx={{ fontSize: "0.875rem", fontWeight: 500 }}
              >
                {row.linkedDocument}
              </Typography>
              <ExternalLink size={14} style={{ flexShrink: 0 }} />
            </Box> */}
            <LatestSubmissionPreview
              submission={row.uploadStatus.latestSubmission}
              nextAvailableAt={row.uploadStatus.nextAvailableAt}
              canUpload={row.uploadStatus.canUpload}
            />
          </Box>
        ),
      },
      {
        key: "completionPercent",
        name: t("completionPercent"),
        sortable: false,
        render: (row: DocumentRequirementRow) => (
          <CompletionCell percent={row.completionPercent} />
        ),
      },
      {
        key: "actions",
        name: t("actions"),
        sortable: false,
        render: (row: DocumentRequirementRow) => {
          const canUpload = row.uploadStatus.canUpload;
          const reasonKey = getUploadDisabledReasonKey(
            row.uploadStatus.disabledReason,
          );
          const disabledReason =
            !canUpload && reasonKey
              ? t(`upload.disabledReasons.${reasonKey}`)
              : undefined;

          return (
            <CustomMenu
              renderAnchor={({ onClick }) => (
                <Button
                  size="small"
                  variant="contained"
                  color="primary"
                  onClick={onClick}
                  sx={{
                    borderRadius: "10px",
                    textTransform: "none",
                    fontWeight: 700,
                    minWidth: 84,
                    px: 2,
                  }}
                >
                  {t("action")}
                </Button>
              )}
              menuProps={{
                anchorOrigin: { vertical: "bottom", horizontal: "right" },
                transformOrigin: { vertical: "top", horizontal: "right" },
                PaperProps: {
                  sx: {
                    mt: 0.75,
                    minWidth: 200,
                    borderRadius: "12px",
                    border: "1px solid",
                    borderColor: "divider",
                    overflow: "hidden",
                    boxShadow: (theme) =>
                      `0 10px 30px ${alpha(theme.palette.common.black, 0.35)}`,
                  },
                },
                MenuListProps: {
                  sx: { py: 0.5 },
                },
              }}
            >
              <Tooltip
                title={disabledReason ?? ""}
                disableHoverListener={canUpload}
                placement="left"
              >
                <span>
                  <MenuItem
                    disabled={!canUpload}
                    onClick={() => setUploadRequirement(row)}
                    sx={{
                      py: 1.1,
                      px: 1.5,
                      gap: 1,
                      borderRadius: 1,
                      mx: 0.5,
                      "&.Mui-disabled": { opacity: 0.45 },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 28 }}>
                      <Upload size={16} />
                    </ListItemIcon>
                    <ListItemText
                      primary={t("upload.action")}
                      primaryTypographyProps={{ fontSize: "0.875rem" }}
                    />
                  </MenuItem>
                </span>
              </Tooltip>
              <MenuItem
                onClick={() => setHistoryRequirement(row)}
                sx={{
                  py: 1.1,
                  px: 1.5,
                  gap: 1,
                  borderRadius: 1,
                  mx: 0.5,
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <History size={16} />
                </ListItemIcon>
                <ListItemText
                  primary={t("history.action")}
                  primaryTypographyProps={{ fontSize: "0.875rem" }}
                />
              </MenuItem>
              <MenuItem
                sx={{
                  py: 1.1,
                  px: 1.5,
                  gap: 1,
                  borderRadius: 1,
                  mx: 0.5,
                }}
              >
                <ListItemIcon sx={{ minWidth: 28 }}>
                  <EyeIcon size={16} />
                </ListItemIcon>
                <ListItemText
                  primary={t("view")}
                  primaryTypographyProps={{ fontSize: "0.875rem" }}
                />
              </MenuItem>
            </CustomMenu>
          );
        },
      },
    ],
    [t],
  );

  const state = TableLayout.useTableState({
    data,
    columns,
    totalPages,
    totalItems,
    params,
    selectable: true,
    getRowId: (row: DocumentRequirementRow) => row.id,
    loading:
      !!projectId &&
      (requirementsQuery.isLoading || requirementsQuery.isFetching),
    searchable: false,
    getRowSx: (_row: DocumentRequirementRow, index: number) => ({
      transition: "background-color 0.15s ease",
      ...(index % 2 === 1 && {
        backgroundColor: "rgba(255, 255, 255, 0.02)",
      }),
      "&:hover": {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
      },
    }),
  });

  return (
    <Box>
      <RequirementStatsCards stats={stats} />

      <Paper
        elevation={0}
        sx={{
          borderRadius: "16px",
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          overflow: "hidden",
          mb: 3,
        }}
      >
        <Box
          sx={{
            px: 2.5,
            py: 2,
            borderBottom: "1px solid",
            borderColor: "divider",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: "10px",
                bgcolor: (theme) => alpha(theme.palette.primary.main, 0.12),
                color: "primary.main",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Filter size={18} />
            </Box>
            <Typography variant="subtitle1" fontWeight={700}>
              {t("filterSearch")}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            {can(PERMISSIONS.projectRequirement.create) && (
              <Button
                variant="contained"
                startIcon={<Plus size={18} />}
                onClick={() => setAddDialogOpen(true)}
                sx={{
                  borderRadius: "10px",
                  textTransform: "none",
                  fontWeight: 600,
                  boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
                }}
              >
                {t("addRequirement")}
              </Button>
            )}
            <Button
              variant="outlined"
              color="primary"
              onClick={clearFilters}
              sx={{
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              {t("clearFilters")}
            </Button>
          </Box>
        </Box>

        <Box sx={{ p: 2.5 }}>
          <Stack spacing={2.5}>
            <Stack
              direction="row"
              spacing={2}
              flexWrap="wrap"
              useFlexGap
              sx={{ alignItems: "center" }}
            >
              <TextField
                select
                size="small"
                label={t("specialization")}
                value={filterSpecialization}
                onChange={(e) => {
                  setFilterSpecialization(e.target.value);
                  params.setPage(1);
                }}
                sx={filterSx}
              >
                <MenuItem value="">{t("allSpecializations")}</MenuItem>
                {specializations.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                label={t("documentType")}
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  params.setPage(1);
                }}
                sx={filterSx}
              >
                <MenuItem value="">{t("allTypes")}</MenuItem>
                {documentTypes.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                label={t("phase")}
                value={filterPhase}
                onChange={(e) => {
                  setFilterPhase(e.target.value);
                  params.setPage(1);
                }}
                sx={filterSx}
              >
                <MenuItem value="">{t("allPhases")}</MenuItem>
                {phases.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                label={t("sendingEntity")}
                value={filterEntity}
                onChange={(e) => {
                  setFilterEntity(e.target.value);
                  params.setPage(1);
                }}
                sx={filterSx}
              >
                <MenuItem value="">{t("allEntities")}</MenuItem>
                {entities.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                size="small"
                placeholder={t("search")}
                value={params.search}
                onChange={(e) => {
                  params.setSearch(e.target.value);
                  params.setPage(1);
                }}
                sx={{
                  flex: 1.5,
                  minWidth: 240,
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    bgcolor: "background.paper",
                    pl: 1.5,
                  },
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search size={18} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Stack>
          </Stack>
        </Box>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          borderRadius: "16px",
          border: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          overflow: "hidden",
        }}
      >
        <TableLayout
          filters={undefined}
          table={
            <TableLayout.Table state={state} loadingOptions={{ rows: 5 }} />
          }
          pagination={<TableLayout.Pagination state={state} />}
        />
      </Paper>
      <AddDocumentRequirementDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
      />
      <UploadRequirementFilesDialog
        open={!!uploadRequirement}
        onClose={() => setUploadRequirement(null)}
        projectId={projectId}
        requirement={uploadRequirement}
      />
      <SubmissionHistoryDialog
        open={!!historyRequirement}
        onClose={() => setHistoryRequirement(null)}
        projectId={projectId}
        requirement={historyRequirement}
      />
    </Box>
  );
}
