import FinancialReportChart from "./financial-report-chart";
import FinancialReportInformation from "./financial-report-information";

export default function FinancialReportCard() {
  return (
    <div className="min-h-[177px] w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div className="min-w-0 flex-1">
          <FinancialReportInformation />
        </div>
        <div className="shrink-0 overflow-hidden">
          <FinancialReportChart />
        </div>
      </div>
    </div>
  );
}
