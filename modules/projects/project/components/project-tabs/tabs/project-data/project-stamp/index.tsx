"use client";

import TabTemplate from "@/components/shared/TabTemplate/TabTemplate";
import ProjectStampPreviewMode from "./preview-mode";
import ProjectStampEditMode from "./edit-mode";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export default function ProjectStampSection() {
  const { can } = usePermissions();

  return (
    <TabTemplate
      title="اضافة ختم المشروع"
      reviewMode={<ProjectStampPreviewMode />}
      editMode={<ProjectStampEditMode />}
      settingsBtn={{
        disabledEdit: !can([
          PERMISSIONS.projectManagement.create,
          PERMISSIONS.projectManagement.update,
        ]),
        items: [
          { title: "طلباتي", onClick: () => {}, disabled: true },
          { title: "أنشاء طلب", onClick: () => {}, disabled: true },
        ],
      }}
    />
  );
}
