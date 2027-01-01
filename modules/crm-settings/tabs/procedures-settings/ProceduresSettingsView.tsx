"use client";

import SubTypeTabs from "./components/SubTypeTabs";
import { ProceduresSettingsProvider } from "@/modules/hr-settings/tabs/procedures-settings";
import type { ProceduresSettingsOuterTab } from "@/modules/hr-settings/tabs/procedures-settings";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

const CRM_PROCEDURES_OUTER_TABS: ProceduresSettingsOuterTab[] = [
  { id: 0, name: "clientRequests", type: "client_request" },
  { id: 1, name: "contracts", type: "contract" },
  { id: 2, name: "priceOffers", type: "price_offer" },
  { id: 3, name: "meetings", type: "meeting" },
];

export default function ProceduresSettingsView() {
  const { can } = usePermissions();

  return (
    <ProceduresSettingsProvider
      config={{
        translationNamespace: "CRMSettingsModule.proceduresSettings",
        outerTabs: CRM_PROCEDURES_OUTER_TABS,
        canManage: can(PERMISSIONS.procedureSettings.crm.update),
      }}
    >
      <div className="p-6 space-y-6">
        <div className="space-y-4">
          <SubTypeTabs />
        </div>
      </div>
    </ProceduresSettingsProvider>
  );
}
