"use client";

import { useTranslations } from "next-intl";
import { InfoField, InfoFieldGrid } from "@/components/shared/info-field";
import { useProject } from "@/modules/all-project/context/ProjectContext";
import { PROJECT_STATUS_MAP } from "@/modules/projects/project/views/list/columns";

export default function ProjectStatusPreviewMode() {
  const t = useTranslations("project");
  const { projectData, isLoading } = useProject();

  // Was hard-coded to "Ongoing" for every project.
  const status =
    projectData?.status !== undefined && projectData?.status !== null
      ? PROJECT_STATUS_MAP[Number(projectData.status)]
      : undefined;

  return (
    <InfoFieldGrid>
      <InfoField
        label={t("projectStatus")}
        value={status ? t(status.labelKey) : undefined}
        loading={isLoading}
      />
      <InfoField label={t("approvalRate")} loading={isLoading} />
    </InfoFieldGrid>
  );
}
