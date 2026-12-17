"use client";

import { useTranslations } from "next-intl";
import { InfoField, InfoFieldGrid } from "@/components/shared/info-field";
import { useProject } from "@/modules/all-project/context/ProjectContext";

export default function ProjectDetailsPreviewMode() {
  const t = useTranslations("project");
  const { projectData, isLoading } = useProject();

  return (
    <InfoFieldGrid>
      <InfoField
        label={t("projectManager")}
        value={projectData?.manager?.name}
        loading={isLoading}
      />
      <InfoField label={t("marketCapacity")} loading={isLoading} />
      <InfoField label={t("contractDate")} loading={isLoading} />
      <InfoField label={t("deliveryDate")} loading={isLoading} />
    </InfoFieldGrid>
  );
}
