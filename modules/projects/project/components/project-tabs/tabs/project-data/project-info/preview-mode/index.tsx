"use client";

import { useTranslations } from "next-intl";
import { InfoField, InfoFieldGrid } from "@/components/shared/info-field";
import { useProject } from "@/modules/all-project/context/ProjectContext";

export default function ProjectInfoPreviewMode() {
  const t = useTranslations("project");
  const { projectData, isLoading } = useProject();

  return (
    <InfoFieldGrid>
      <InfoField
        label={t("projectName")}
        value={projectData?.name}
        loading={isLoading}
      />
      <InfoField
        label={t("projectType")}
        value={projectData?.project_type?.name}
        loading={isLoading}
      />
      {/* The API has no specialization or consultant yet; these used to show
          made-up sample text, so they stay empty until the backend sends them. */}
      <InfoField label={t("projectSpecialization")} loading={isLoading} />
      <InfoField label={t("approvedConsultant")} loading={isLoading} />
    </InfoFieldGrid>
  );
}
