import ContractStatusCard from "./components/contract-status-card";
import EmptyStatisticsCard from "./components/empty-card";
import FinancialReportCard from "./components/financial-report-card";
import TasksStatisticCard from "./components/tasks-statistic-card";
import WorkingTimeCard from "./components/working-time-card";

export default function StatisticsCardsSection() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
      <ContractStatusCard />
      <WorkingTimeCard />
      <FinancialReportCard />
      <TasksStatisticCard />

      {/* 
      <EmptyStatisticsCard
        title="حالة العقد"
        description="لا يوجد عقود حالية"
      /> 
      <EmptyStatisticsCard title="وقت الدوام" description="لا يوجد بيانات" />
      
      <EmptyStatisticsCard
        title="التقرير المالي"
        description="لا يوجد بيانات"
      />
      <EmptyStatisticsCard title="المهام" description="لا يوجد بيانات" />
       */}
    </div>
  );
}
