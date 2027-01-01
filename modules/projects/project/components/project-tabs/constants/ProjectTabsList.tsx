"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { SystemTab } from "@/modules/settings/types/SystemTab";
import {
  FileText,
  Paperclip,
  UserCog,
  Share2,
  Shield,
  Users,
  UsersRound,
  Wrench,
  HardHat,
  Building2,
  MapPin,
  ClipboardList,
  ShieldPlus,
} from "lucide-react";
import FolderSyncIconWithCount from "@/components/icons/folder-sync";
import type { ProjectPermissions } from "@/services/api/all-projects/types/response";
import ProjectDataTab from "../tabs/project-data";
import AttachmentsTab from "../tabs/attachments";
import StaffTab from "../tabs/staff";
import CadreTab from "../tabs/cadre";
import DocumentCycleTab from "../tabs/document-cycle";
import DocumentRequirementsTab from "../tabs/document-requirements";
import SequenceOfProceduresTab from "../tabs/sequence-of-procedures";
import RolesTab from "../tabs/roles";
import useCurrentAuthCompany from "@/hooks/use-auth-company";
import { useProject } from "@/modules/all-project/context/ProjectContext";
import { useProjectMyPermissionsFlat } from "@/modules/projects/project/query/useProjectMyPermissionsFlat";
import {
  hasAnyAttachmentsTabPermission,
  hasAnyDocumentCycleTabPermission,
  hasAnyRolesTabPermission,
  hasAnyStaffTabPermission,
  hasAnyShareTabPermission,
  hasAnyMaintenanceTabPermission,
} from "@/modules/projects/project/utils/projectMyPermissions";
import ShareTab from "../tabs/share";
import ContractorsTab from "../tabs/contractors";
import MaintenanceEmergencyTab from "../tabs/maintenance-emergency";
import ManagementsTab from "../tabs/managements";
import DistrictsTab from "../tabs/districts";
import { useConstructionsNestedTabs } from "./useConstructionsNestedTabs";
import WorkOrdersTab from "../tabs/work-orders";
import SafetyTab from "../tabs/safety";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import {
  PROJECT_SECTIONS,
  type ProjectSection,
} from "@/modules/projects/project/constants/projectPermissionKeys";
import { resolveProjectSectionAccess } from "@/modules/projects/project/utils/projectSectionAccess";

const STAKEHOLDERS_GROUP_ID = "project-tab-stakeholders";
const DOCUMENT_MANAGEMENT_GROUP_ID = "project-tab-document-management";
const CONSTRUCTIONS_GROUP_ID = "project-tab-constructions";

function isSettingShown(value: boolean | number | undefined | null): boolean {
  return value === true || value === 1;
}

/** Sub-sections under «أصحاب المصلحة» (RTL: المعنيين on the right). */
function createStakeholderSubTabs(
  tProject: ReturnType<typeof useTranslations<"project">>,
): SystemTab[] {
  return [
    {
      id: "project-tab-staff",
      title: tProject("tabs.concernedParties"),
      icon: <UserCog className="w-4 h-4" />,
      content: <StaffTab />,
    },
    {
      id: "project-tab-cadre",
      title: tProject("tabs.staff"),
      icon: <UsersRound className="w-4 h-4" />,
      content: <CadreTab />,
    },
    {
      id: "project-tab-contractors",
      title: tProject("tabs.contractors"),
      icon: <HardHat className="w-4 h-4" />,
      content: <ContractorsTab />,
    },
    {
      id: "project-tab-roles",
      title: tProject("tabs.rolesAndPermissions"),
      icon: <Shield className="w-4 h-4" />,
      content: <RolesTab />,
    },
    {
      id: "project-tab-share",
      title: tProject("tabs.sharedEntities"),
      icon: <Share2 className="w-4 h-4" />,
      content: <ShareTab />,
    },
    {
      id: "project-tab-managements",
      title: tProject("tabs.managements"),
      icon: <Building2 className="w-4 h-4" />,
      content: <ManagementsTab />,
    },
    {
      id: "project-tab-districts",
      title: tProject("tabs.districts"),
      icon: <MapPin className="w-4 h-4" />,
      content: <DistrictsTab />,
    },
  ];
}

/** Sub-sections under «إدارة الوثائق». */
function createDocumentManagementSubTabs(
  tProject: ReturnType<typeof useTranslations<"project">>,
): SystemTab[] {
  return [
    {
      id: "project-tab-document-cycle",
      title: tProject("tabs.documentCycle"),
      icon: <FolderSyncIconWithCount />,
      content: <DocumentCycleTab />,
    },
    {
      id: "project-tab-sequence-of-procedures",
      title: tProject("tabs.sequenceOfProcedures"),
      content: <SequenceOfProceduresTab />,
    },
    {
      id: "project-tab-document-requirements",
      title: tProject("tabs.documentRequirements"),
      content: <DocumentRequirementsTab />,
    },
  ];
}

function passesProjectTypeVisibility(
  tabId: string,
  permissions: ProjectPermissions | null | undefined,
): boolean {
  if (!permissions) return true;
  switch (tabId) {
    case "project-tab-staff":
    case "project-tab-cadre":
      return permissions.employee_contract_setting?.is_all_data_visible === 1;
    case "project-tab-contractors":
      return isSettingShown(permissions.contractor_setting?.is_shown);
    case "project-tab-roles":
      return (
        permissions.roles_and_permissions_setting?.is_all_data_visible === 1
      );
    case "project-tab-share":
      return permissions.project_sharing_setting?.is_all_data_visible === 1;
    case "project-tab-managements":
      return isSettingShown(permissions.project_management_setting?.is_shown);
    case "project-tab-document-cycle":
    case "project-tab-sequence-of-procedures":
    case "project-tab-document-requirements":
      return permissions.attachment_cycle_setting?.is_all_data_visible === 1;
    case "project-tab-attachments":
      return permissions.archive_library_setting?.is_all_data_visible === 1;
    case "project-tab-maintenance":
      return isSettingShown(
        permissions.maintenance_emergency_setting?.is_shown,
      );
    case CONSTRUCTIONS_GROUP_ID:
    case "project-tab-work-orders":
      return isSettingShown(permissions.construction_setting?.is_shown);
    case "project-tab-work-orders-top":
      return isSettingShown(permissions.project_order_permit_setting?.is_shown);
    case "project-tab-safety":
      return isSettingShown(permissions.safety_task_setting?.is_shown);
    default:
      if (tabId.startsWith("project-tab-department-")) {
        return isSettingShown(permissions.construction_setting?.is_shown);
      }
      return true;
  }
}

type CompanyProjectAccess = {
  canViewProjects: boolean;
  canListRequirements: boolean;
};

/** Sections checked by their own keys, see `useProjectSectionAccess`. */
function sectionOfTab(tabId: string): ProjectSection | null {
  if (tabId === "project-tab-contractors") return PROJECT_SECTIONS.contractor;
  if (tabId === "project-tab-safety") return PROJECT_SECTIONS.safety;
  if (
    tabId === "project-tab-work-orders" ||
    tabId === "project-tab-work-orders-top" ||
    tabId.startsWith("project-tab-department-")
  ) {
    return PROJECT_SECTIONS.workOrder;
  }
  return null;
}

function passesFlatPermission(
  tabId: string,
  projectId: string | undefined,
  flatPermissionsFetched: boolean,
  flatPerms: ReturnType<typeof useProjectMyPermissionsFlat>["data"],
  companyAccess: CompanyProjectAccess,
): boolean {
  if (tabId === "project-tab-document-requirements") {
    return (
      companyAccess.canListRequirements &&
      (!projectId ||
        !flatPermissionsFetched ||
        hasAnyDocumentCycleTabPermission(flatPerms))
    );
  }
  if (!projectId || !flatPermissionsFetched) return true;
  const section = sectionOfTab(tabId);
  if (section) {
    return resolveProjectSectionAccess({
      section,
      flat: flatPerms,
      isFetched: flatPermissionsFetched,
      isInsideProject: true,
      canViewProjects: companyAccess.canViewProjects,
      canUpdateProjects: false,
    }).canView;
  }
  switch (tabId) {
    case "project-tab-attachments":
      return hasAnyAttachmentsTabPermission(flatPerms);
    case "project-tab-staff":
    case "project-tab-cadre":
      return hasAnyStaffTabPermission(flatPerms);
    case "project-tab-document-cycle":
    case "project-tab-sequence-of-procedures":
      return hasAnyDocumentCycleTabPermission(flatPerms);
    case "project-tab-roles":
      return hasAnyRolesTabPermission(flatPerms);
    case "project-tab-share":
      return hasAnyShareTabPermission(flatPerms);
    case "project-tab-maintenance":
      return hasAnyMaintenanceTabPermission(flatPerms);
    default:
      return true;
  }
}

function shouldShowTopLevelTab(
  tabId: string,
  permissions: ProjectPermissions | null | undefined,
  projectId: string | undefined,
  flatPermissionsFetched: boolean,
  flatPerms: ReturnType<typeof useProjectMyPermissionsFlat>["data"],
  companyAccess: CompanyProjectAccess,
): boolean {
  if (!passesProjectTypeVisibility(tabId, permissions)) return false;
  return passesFlatPermission(
    tabId,
    projectId,
    flatPermissionsFetched,
    flatPerms,
    companyAccess,
  );
}

export function useProjectTabsList(): SystemTab[] {
  const tProject = useTranslations("project");
  const { projectData, projectId } = useProject();
  const { data: authCompanyData } = useCurrentAuthCompany();
  const permissions = projectData?.permissions;
  const constructionsNestedTabs = useConstructionsNestedTabs("project");

  const { data: flatPerms, isFetched: flatPermissionsFetched } =
    useProjectMyPermissionsFlat(projectId);

  const { can } = usePermissions();
  const canViewProjects = can(PERMISSIONS.projectManagement.view);
  const canListRequirements = can(PERMISSIONS.projectRequirement.list);

  return useMemo(() => {
    const companyAccess = { canViewProjects, canListRequirements };
    const projectDataTab: SystemTab = {
      id: "project-tab-data",
      title: tProject("tabs.projectDetails"),
      icon: <Building2 className="w-4 h-4" />,
      content: <ProjectDataTab />,
    };

    const attachmentsTab: SystemTab = {
      id: "project-tab-attachments",
      title: tProject("tabs.attachments"),
      icon: <Paperclip className="w-4 h-4" />,
      content: <AttachmentsTab />,
    };
    const maintenanceTab: SystemTab = {
      id: "project-tab-maintenance",
      title: tProject("tabs.maintenanceAndEmergencies"),
      icon: <Wrench className="w-4 h-4" />,
      content: <MaintenanceEmergencyTab />,
    };
    const stakeholderSubTabs = createStakeholderSubTabs(tProject);
    const documentManagementSubTabs = createDocumentManagementSubTabs(tProject);

    const ownerCompanyId = projectData?.company_id;
    const currentCompanyId = authCompanyData?.payload?.id;
    const showShareTab =
      Boolean(ownerCompanyId) &&
      Boolean(currentCompanyId) &&
      ownerCompanyId === currentCompanyId;

    const visibleStakeholderSubs = stakeholderSubTabs.filter((tab) => {
      if (tab.id === "project-tab-share" && !showShareTab) return false;
      return shouldShowTopLevelTab(
        tab.id,
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      );
    });

    const stakeholdersTab: SystemTab | null =
      visibleStakeholderSubs.length > 0
        ? {
            id: STAKEHOLDERS_GROUP_ID,
            title: tProject("tabs.stakeholders"),
            icon: <Users className="w-4 h-4" />,
            content: <></>,
            nestedTabs: visibleStakeholderSubs,
          }
        : null;

    const visibleDocumentManagementSubs = documentManagementSubTabs.filter(
      (tab) =>
        shouldShowTopLevelTab(
          tab.id,
          permissions,
          projectId,
          flatPermissionsFetched,
          flatPerms,
          companyAccess,
        ),
    );

    const documentManagementTab: SystemTab | null =
      visibleDocumentManagementSubs.length > 0
        ? {
            id: DOCUMENT_MANAGEMENT_GROUP_ID,
            title: tProject("tabs.documentManagement"),
            icon: <FileText className="w-4 h-4" />,
            content: <></>,
            nestedTabs: visibleDocumentManagementSubs,
          }
        : null;

    const visibleConstructionsSubs = constructionsNestedTabs.filter((tab) =>
      shouldShowTopLevelTab(
        tab.id,
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      ),
    );

    const constructionsTab: SystemTab | null =
      visibleConstructionsSubs.length > 0
        ? {
            id: CONSTRUCTIONS_GROUP_ID,
            title: tProject("tabs.constructions"),
            icon: <Building2 className="w-4 h-4" />,
            content: <></>,
            nestedTabs: visibleConstructionsSubs,
          }
        : null;

    const workOrdersTopTab: SystemTab = {
      id: "project-tab-work-orders-top",
      title: tProject("tabs.ordersOfWork"),
      icon: <ClipboardList className="w-4 h-4" />,
      content: <WorkOrdersTab />,
    };

    const safetyTab: SystemTab = {
      id: "project-tab-safety",
      title: tProject("tabs.safety"),
      icon: <ShieldPlus className="w-4 h-4" />,
      content: <SafetyTab />,
    };

    const topLevel: SystemTab[] = [projectDataTab];

    if (
      shouldShowTopLevelTab(
        "project-tab-attachments",
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      )
    ) {
      topLevel.push(attachmentsTab);
    }

    if (stakeholdersTab) topLevel.push(stakeholdersTab);

    if (
      shouldShowTopLevelTab(
        "project-tab-work-orders-top",
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      )
    ) {
      topLevel.push(workOrdersTopTab);
    }

    if (constructionsTab) topLevel.push(constructionsTab);

    if (
      shouldShowTopLevelTab(
        "project-tab-safety",
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      )
    ) {
      topLevel.push(safetyTab);
    }

    if (documentManagementTab) topLevel.push(documentManagementTab);

    if (
      shouldShowTopLevelTab(
        "project-tab-maintenance",
        permissions,
        projectId,
        flatPermissionsFetched,
        flatPerms,
        companyAccess,
      )
    ) {
      topLevel.push(maintenanceTab);
    }

    return topLevel;
  }, [
    permissions,
    projectData?.company_id,
    authCompanyData?.payload?.id,
    projectId,
    flatPermissionsFetched,
    flatPerms,
    tProject,
    constructionsNestedTabs,
    canViewProjects,
    canListRequirements,
  ]);
}
