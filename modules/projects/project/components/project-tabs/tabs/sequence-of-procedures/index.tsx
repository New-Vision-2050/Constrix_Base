"use client";

import SubTypeTabs from "@/modules/hr-settings/tabs/procedures-settings/components/SubTypeTabs";
import { ProceduresSettingsProvider } from "@/modules/hr-settings/tabs/procedures-settings";
import { Box, CircularProgress, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useOptionalProject } from "@/modules/all-project/context/ProjectContext";
import { useDocumentSequenceOuterTabs } from "./useDocumentSequenceOuterTabs";
import { useProjectMyPermissionsFlat } from "@/modules/projects/project/query/useProjectMyPermissionsFlat";
import { hasProjectPermissionKey } from "@/modules/projects/project/utils/projectMyPermissions";
import { PROJECT_ARCHIVE_CYCLE_UPDATE } from "@/modules/projects/project/constants/projectPermissionKeys";

/**
 * Document Management → Sequence of procedures.
 * Outer tabs come from:
 * GET procedure-settings/internal-procedures?type=project_procedure&project_id=…
 */
export default function SequenceOfProceduresTab() {
  const tc = useTranslations("CRMSettingsModule.proceduresSettings.common");
  const routeParams = useParams();
  const projectIdFromRoute =
    typeof routeParams?.id === "string" ? routeParams.id : undefined;
  const projectId =
    useOptionalProject()?.projectId ?? projectIdFromRoute;

  const { outerTabs, isLoading, isError } =
    useDocumentSequenceOuterTabs(projectId);

  const { data: projectPermissions } = useProjectMyPermissionsFlat(projectId);

  if (!projectId) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">{tc("loadError")}</Typography>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="text.secondary">{tc("loadError")}</Typography>
      </Box>
    );
  }

  return (
    <ProceduresSettingsProvider
      config={{
        translationNamespace: "CRMSettingsModule.proceduresSettings",
        outerTabs,
        hideWorkPlanTabs: true,
        addProcedureVariant: "document-classification",
        canManage: hasProjectPermissionKey(
          projectPermissions,
          PROJECT_ARCHIVE_CYCLE_UPDATE,
        ),
        projectId,
      }}
    >
      <Box sx={{ p: 3 }}>
        <SubTypeTabs />
      </Box>
    </ProceduresSettingsProvider>
  );
}
