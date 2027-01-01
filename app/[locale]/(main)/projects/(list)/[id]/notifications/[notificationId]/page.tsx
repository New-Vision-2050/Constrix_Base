"use client";

import { useParams } from "@i18n/navigation";
import { ProjectProvider } from "@/modules/all-project/context/ProjectContext";
import NotificationDetailView from "@/modules/projects/project/components/project-tabs/tabs/maintenance-emergency/components/NotificationDetailView";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { withPermissionsPage } from "@/lib/permissions/client/withPermissionsPage";

function ProjectNotificationDetailPage() {
  const params = useParams();
  const projectId = params?.id as string | undefined;
  const notificationId = params?.notificationId as string | undefined;

  if (!projectId || !notificationId) {
    return null;
  }

  return (
    <ProjectProvider projectId={projectId}>
      <NotificationDetailView projectId={projectId} notificationId={notificationId} />
    </ProjectProvider>
  );
}

export default withPermissionsPage(ProjectNotificationDetailPage, [
  PERMISSIONS.projectManagement.view,
]);
