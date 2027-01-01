"use client";

import StatisticsChart from "./components/StatisticsChart";
import StoresStatistics from "./components/StoresStatistics";
import RequestsTable from "./components/RequestsTable";
import Can from "@/lib/permissions/client/Can";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export default function HomeStore() {
  return (
    <div className="w-full min-h-screen   p-6" dir="rtl">
      <Can check={[PERMISSIONS.ecommerce.dashboard.view]}>
        <div className="max-w-[1400px] mx-auto space-y-6">
          {/* Statistics and Chart Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Can check={[PERMISSIONS.ecommerce.dashboard.ordersChart]}>
              <StatisticsChart />
            </Can>
            <Can check={[PERMISSIONS.ecommerce.dashboard.warehousesTable]}>
              <StoresStatistics />
            </Can>
          </div>

          {/* Requests Table */}
          <Can check={[PERMISSIONS.ecommerce.order.list]}>
            <RequestsTable />
          </Can>
        </div>
      </Can>
    </div>
  );
}
