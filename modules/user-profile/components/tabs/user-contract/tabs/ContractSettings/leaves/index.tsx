"use client";

import Can from "@/lib/permissions/client/Can";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import LeaveBalancesPanel from "./components/LeaveBalancesPanel";

/**
 * "الإجازات" tab (user profile → contract settings).
 *
 * Shows the user's leave policies with live per-year balances and lets HR
 * assign/unassign policies (sync semantics). Visible only with the
 * `leave-policy.assign` permission.
 */
export default function LeavesTab({ userId }: { userId: string }) {
  return (
    <Can check={[PERMISSIONS.vacations.settings.leavePolicy.assign]}>
      <LeaveBalancesPanel userId={userId} />
    </Can>
  );
}
