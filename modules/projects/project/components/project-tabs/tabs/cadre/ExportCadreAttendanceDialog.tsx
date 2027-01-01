"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
} from "@mui/material";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { AttendanceReportsApi } from "@/services/api/hr-reports/attendance";
import {
  useAttendanceWizardBranches,
  useAttendanceWizardManagements,
} from "@/modules/hr-reports/attendance/components/report-wizard/useAttendanceWizardStep2Queries";
import { resolveApiMessage } from "../staff/utils/resolveApiMessage";
import type { Employee } from "../staff/types";

const UNSET = "";

type Props = {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  employees: Employee[];
  /** Rows ticked in the table when export was pressed. */
  preselected?: Employee[];
};

export default function ExportCadreAttendanceDialog({
  open,
  onClose,
  projectId,
  employees,
  preselected = [],
}: Props) {
  const t = useTranslations("project");
  const today = new Date().toISOString().slice(0, 10);
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [branchId, setBranchId] = useState(UNSET);
  const [managementId, setManagementId] = useState(UNSET);
  const [selected, setSelected] = useState<Employee[]>([]);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const branches = useAttendanceWizardBranches();
  const managements = useAttendanceWizardManagements(branchId || undefined);

  useEffect(() => {
    if (open) {
      setDownloadUrl(null);
      setSelected(preselected);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // unique users (a user can appear once per assignment)
  const uniqueEmployees = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((e) => map.set(e.user.id, e));
    return [...map.values()];
  }, [employees]);

  const mutation = useMutation({
    mutationFn: async () => {
      const source = selected.length > 0 ? selected : uniqueEmployees;
      const ids = [...new Set(source.map((e) => e.user.id))];
      const res = await AttendanceReportsApi.createEmployeesReport({
        user_ids: ids,
        project_id: projectId,
        date_from: dateFrom,
        date_to: dateTo,
        branch_id: branchId || null,
        management_id: managementId || null,
      });
      return res.data?.payload;
    },
    onSuccess: (payload) => {
      const url = payload?.download_url ?? null;
      setDownloadUrl(url);
      toast.success(t("cadre.exportReady"));
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    },
    onError: (error: unknown) => {
      toast.error(resolveApiMessage(error, t("cadre.exportError")));
    },
  });

  const invalidDates = !dateFrom || !dateTo || dateFrom > dateTo;
  const noEmployees = uniqueEmployees.length === 0;

  return (
    <Dialog
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>{t("cadre.exportDialogTitle")}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: "grid", gap: 2, pt: 1 }}>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            <TextField
              type="date"
              label={t("cadre.exportDateFrom")}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: dateTo || undefined }}
              fullWidth
            />
            <TextField
              type="date"
              label={t("cadre.exportDateTo")}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: dateFrom || undefined }}
              fullWidth
            />
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            <TextField
              select
              label={t("cadre.exportBranch")}
              value={branchId}
              disabled={branches.isLoading}
              onChange={(e) => {
                setBranchId(e.target.value);
                setManagementId(UNSET);
              }}
              fullWidth
            >
              <MenuItem value={UNSET}>{t("cadre.exportAll")}</MenuItem>
              {(branches.data ?? []).map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label={t("cadre.exportManagement")}
              value={managementId}
              disabled={!branchId || managements.isLoading}
              onChange={(e) => setManagementId(e.target.value)}
              fullWidth
            >
              <MenuItem value={UNSET}>{t("cadre.exportAll")}</MenuItem>
              {(managements.data ?? []).map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.name}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <Autocomplete
            multiple
            disableCloseOnSelect
            options={uniqueEmployees}
            value={selected}
            onChange={(_, v) => setSelected(v)}
            getOptionLabel={(o) => o.user.name}
            isOptionEqualToValue={(a, b) => a.user.id === b.user.id}
            renderInput={(params) => (
              <TextField
                {...params}
                label={t("cadre.exportEmployees")}
                helperText={t("cadre.exportEmployeesHint")}
              />
            )}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={mutation.isPending}>
          {t("cancel")}
        </Button>
        {downloadUrl ? (
          <Button
            variant="outlined"
            href={downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("cadre.exportDownload")}
          </Button>
        ) : null}
        <Button
          variant="contained"
          disabled={invalidDates || noEmployees || mutation.isPending}
          onClick={() => mutation.mutate()}
          startIcon={
            mutation.isPending ? (
              <CircularProgress color="inherit" size={18} />
            ) : null
          }
        >
          {t("cadre.exportGenerate")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
