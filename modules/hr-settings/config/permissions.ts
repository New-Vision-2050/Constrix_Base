import { PERMISSIONS } from "@/lib/permissions/permission-names";

/** The leave settings tab opens with any permission on one of its sections. */
export const VACATION_SETTINGS_PERMISSIONS = Object.values(
  PERMISSIONS.vacations.settings,
).flatMap((section) => Object.values(section));

/** HR settings opens for whoever can open one of its tabs. */
export const HR_SETTINGS_PERMISSIONS = [
  ...Object.values(PERMISSIONS.attendance.settings),
  ...VACATION_SETTINGS_PERMISSIONS,
  PERMISSIONS.advancePolicy.list,
  PERMISSIONS.medicalInsurance.list,
  PERMISSIONS.procedureSettings.hr.view,
];
