import StatisticsCard from "@/components/shared/StatisticsCard";
import { UserIcon, UsersIcon, ActivityIcon, Calendar } from "lucide-react";
import { useTranslations } from "next-intl";
import { useClientsDataCxt } from "../../context/ClientsDataCxt";

// Loading skeleton for cards
const LoadingSkeleton = () => (
  <div className="flex w-full min-h-[250px] items-center justify-between gap-4 overflow-x-auto whitespace-nowrap">
    {[...Array(4)].map((_, idx) => (
      <div
        key={idx}
        className="flex-1 min-w-[200px] h-[140px] bg-gray-100 animate-pulse rounded-lg"
      ></div>
    ))}
  </div>
);

export default function ClientsStatisticsCards() {
  // TODO: Get clients summary data
  const { widgetsData, widgetsLoading } = useClientsDataCxt();
  // from context

  const t = useTranslations("ClientsModule.StatisticsCards");

  // Show loading skeleton while data is being fetched
  if (widgetsLoading) {
    return <LoadingSkeleton />;
  }

  // Dynamic card data based on attendance summary
  const cardsData = [
    {
      label: t("totalClients"),
      value: Number(widgetsData?.[0]?.total || "0").toFixed(2),
      percentage: Number(widgetsData?.[0]?.percentage || "0").toFixed(2),
      percentageColor: "hsl(var(--success))",
      icon: <UserIcon size={24} color="#B39DDB" />,
    },
    {
      label: t("totalClientsInLastMonth"),
      value: Number(widgetsData?.[1]?.total || "0").toFixed(2),
      percentage: Number(widgetsData?.[1]?.percentage || "0").toFixed(2),
      percentageColor: "hsl(var(--danger))",
      icon: <UsersIcon size={24} color="#B39DDB" />,
    },
    {
      label: t("activeClients"),
      value: Number(widgetsData?.[2]?.total || "0").toFixed(2),
      percentage: Number(widgetsData?.[2]?.percentage || "0").toFixed(2),
      percentageColor: "hsl(var(--success))",
      icon: <ActivityIcon size={24} color="#B39DDB" />,
    },
    {
      label: t("inactiveClients"),
      value: Number(widgetsData?.[3]?.total || "0").toFixed(2),
      percentage: Number(widgetsData?.[3]?.percentage || "0").toFixed(2),
      percentageColor: "hsl(var(--warning))",
      icon: <Calendar size={24} color="#6EC1E4" />,
    },
  ];

  return (
    <div className="flex w-full min-h-[250px] items-center justify-between gap-4 overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
      {cardsData.map((card, index) => (
        <StatisticsCard
          key={index}
          label={card.label}
          value={card.value}
          percentage={+card.percentage}
          percentageColor={card.percentageColor}
          icon={card.icon}
        />
      ))}
    </div>
  );
}
