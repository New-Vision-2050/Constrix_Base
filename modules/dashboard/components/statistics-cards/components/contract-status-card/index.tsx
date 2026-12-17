import ContractStatusHeader from "./header-section";
import ContractStatusCardContent from "./contract-card-content";
import { ProfileWidgetContract } from "@/modules/user-profile/types/profile-widgets";

type PropsT = {
  contractData?: ProfileWidgetContract;
};

export default function ContractStatusCard({ contractData }: PropsT) {
  return (
    <div className="flex min-h-[177px] w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-sm p-4">
      {/* Header Section */}
      <ContractStatusHeader contractData={contractData} />

      {/* Contract Details */}
      <ContractStatusCardContent contractData={contractData} />
    </div>
  );
}
