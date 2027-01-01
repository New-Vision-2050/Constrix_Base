"use client";

import TabTemplate from "@/components/shared/TabTemplate/TabTemplate";
import ProjectDetailsPreviewMode from "./preview-mode";
import ProjectDetailsEditMode from "./edit-mode";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export default function ProjectDetailsSection() {
  const { can } = usePermissions();

  return (
    <TabTemplate
      title="تفاصيل المشروع"
      reviewMode={<ProjectDetailsPreviewMode />}
      editMode={<ProjectDetailsEditMode />}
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
