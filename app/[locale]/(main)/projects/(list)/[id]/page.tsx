"use client";

import AllProjectDetails from "@/modules/projects/project";
import { useParams } from "@i18n/navigation";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { withPermissionsPage } from "@/lib/permissions/client/withPermissionsPage";

function ProjectDetailsPage() {
  const params = useParams();
  const projectId = params?.id as string;

  return <AllProjectDetails projectId={projectId} />;
}

export default withPermissionsPage(ProjectDetailsPage, [
  PERMISSIONS.projectManagement.view,
]);
