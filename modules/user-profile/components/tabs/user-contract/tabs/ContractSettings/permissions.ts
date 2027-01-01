import { PERMISSIONS } from "@/lib/permissions/permission-names";

/** Each section asks for the permission its API asks for. The tab opens with any one of them. */
export const CONTRACT_SETTINGS_PERMISSIONS = [
  PERMISSIONS.vacations.settings.leavePolicy.assign,
  PERMISSIONS.vacations.leaveRequests.list,
  PERMISSIONS.advancePolicy.assign,
  PERMISSIONS.vacations.advanceRequests.list,
];
