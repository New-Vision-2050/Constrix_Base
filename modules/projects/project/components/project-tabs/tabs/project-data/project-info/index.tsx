"use client";

import TabTemplate from "@/components/shared/TabTemplate/TabTemplate";
import ProjectInfoPreviewMode from "./preview-mode";
import ProjectInfoEditMode from "./edit-mode";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export default function ProjectInfoSection() {
  const { can } = usePermissions();

  return (
    <TabTemplate
      title="بيانات المشروع"
      reviewMode={<ProjectInfoPreviewMode />}
      editMode={<ProjectInfoEditMode />}
      settingsBtn={{
        disabledEdit: !can(PERMISSIONS.projectManagement.update),
        items: [
          { title: "طلباتي", onClick: () => {}, disabled: true },
          { title: "أنشاء طلب", onClick: () => {}, disabled: true },
        ],
      }}
    />
  );
}
