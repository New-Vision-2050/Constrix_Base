"use client";

import TabTemplate from "@/components/shared/TabTemplate/TabTemplate";
import ProjectStatusPreviewMode from "./preview-mode";
import ProjectStatusEditMode from "./edit-mode";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export default function ProjectStatusSection() {
  const { can } = usePermissions();

  return (
    <TabTemplate
      title="حالة المشروع"
      reviewMode={<ProjectStatusPreviewMode />}
      editMode={<ProjectStatusEditMode />}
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
