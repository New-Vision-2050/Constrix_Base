import React from "react";
import { Card } from "@/components/ui/card";
import { MapPin, MoreVertical, PencilIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale } from "next-intl";
import { useTranslations } from "next-intl";
import { Branch } from "@/modules/company-profile/types/company";
import { SheetFormBuilder } from "@/modules/form-builder";
import { addNewBranchFormConfig } from "../branches-info/add-new-branch-form-config";
import { useModal } from "@/hooks/use-modal";
import ChangeBranchDialog from "./change-branch-dialog";
import { baseURL } from "@/config/axios-config";
import { updateBranchFormConfig } from "../branches-info/update-branch-form-config";
import AssignUsersToBranch from "./AssignUsersToBranch";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

interface BranchCardProps {
  branch: Branch;
  branches: Branch[];
  className?: string;
  handleBranchesRefetch: () => void;
}

const BranchCard = ({ branch, branches, className = "",handleBranchesRefetch }: BranchCardProps) => {
  const [isOpen, handleOpen, handleClose] = useModal();
  const [isAssignUsersOpen, handleAssignUsersOpen, handleAssignUsersClose] =
    useModal();
  const local = useLocale();
  const t = useTranslations("companyProfile.branches.card");
  const { can } = usePermissions();
  // Branches are edited here and in the organizational structure: either permission is enough
  const canUpdate = can([
    PERMISSIONS.companyProfile.branch.update,
    PERMISSIONS.organization.branch.update,
  ]);
  const isRTL = local === "ar";
  const isMainBranch = branch?.parent_id === null;
  const isMultipleBranch = branches.length > 1;

  const detailRows = [
    { label: t("branchManager"), value: branch.manager?.name ?? "-" },
    { label: t("employeeCount"), value: branch.user_count ?? 0 },
    // { label: "عدد الاقسام", value: branch.department_count ?? 0 },
    { label: t("email"), value: branch.email ?? "—" },
    { label: t("mobileNumber"), value: branch.phone ?? "—" },
  ];

  return (
    <div className={`w-full p-4 rounded-md ${className}`}>
      <div className="flex justify-between items-center mb-4">
        <div className="flex flex-col items-start">
          <h2 className="text-2xl font-bold mb-1">{branch?.name}</h2>
          <div className="flex items-center">
            <MapPin className="ml-1 text-pink-500" size={18} />
            <span>{branch?.country_name}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            className={cn(
              "px-4 py-1 rounded-full",
              isMainBranch
                ? "bg-primary/10 text-primary hover:bg-primary/15 "
                : "bg-primary/10 text-primary hover:bg-primary/15 "
            )}
          >
            {isMainBranch ? t("main") : t("sub")}
          </Badge>
          {canUpdate && (
            <DropdownMenu dir={isRTL ? "rtl" : "ltr"}>
              <DropdownMenuTrigger className="text-foreground">
                <MoreVertical size={24} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={handleOpen}
                  className="text-start block"
                >
                  {t("edit")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
      <Card className="border bg-transparent rounded-lg overflow-hidden">
        <div className="flex flex-col">
          {detailRows.map((row, index) => (
            <div key={index} className="flex group">
              <div className="w-1/3 bg-background p-4 text-right font-medium">
                {row.label}
              </div>
              <div className="w-2/3 p-4 text-right border-b group-last:border-b-0">
                {row.value}
              </div>
            </div>
          ))}
          {/* Users Can Edit Branch (users can access) */}
          <div className="flex group">
            <div className="w-1/3 bg-background p-4 text-right font-medium">
              {t("users")}
            </div>
            <div className="w-2/3 p-4 text-right border-b group-last:border-b-0">
              <div className="flex items-center justify-between">
                {/* Users */}
                <div className="flex items-center gap-2 flex-wrap flex-grow">
                  {/* manager */}
                  <span
                    className="inline-block px-2 py-1 text-xs font-semibold leading-none rounded-full whitespace-nowrap"
                    style={{
                      backgroundColor: "hsl(var(--muted))",
                      color: "hsl(var(--muted-foreground))",
                    }}
                  >
                    {branch.manager?.name}
                  </span>
                  {/* users */}
                  {branch?.users_can_access?.map((user) => (
                    <span
                      key={user?.id}
                      className="inline-block px-2 py-1 text-xs font-semibold leading-none rounded-full whitespace-nowrap"
                      style={{
                        backgroundColor: "hsl(var(--muted))",
                        color: "hsl(var(--muted-foreground))",
                      }}
                    >
                      {user?.name}
                    </span>
                  ))}
                </div>
                {/* Edit Icon */}
                {canUpdate && (
                  <PencilIcon
                    size={20}
                    onClick={handleAssignUsersOpen}
                    className="text-primary cursor-pointer"
                  />
                )}
                <AssignUsersToBranch
                  branchId={branch?.id}
                  usersIds={branch?.users_can_access?.map((user) => user?.id) || []}
                  manager={branch?.manager}
                  isOpen={isAssignUsersOpen}
                  handleClose={handleAssignUsersClose}
                  handleBranchesRefetch={handleBranchesRefetch}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>
      <SheetFormBuilder
        config={{
          ...updateBranchFormConfig(branches, branch, isMainBranch),
        }}
        isOpen={isOpen}
        onOpenChange={handleClose}
      />
      {canUpdate && isMultipleBranch && isMainBranch && (
        <ChangeBranchDialog branches={branches} branchId={branch?.id} />
      )}
    </div>
  );
};

const BranchInfo = ({ branches,handleBranchesRefetch }: { branches: Branch[],handleBranchesRefetch: () => void }) => {
  return (
    <div className="bg-sidebar grid grid-cols-2">
      {branches?.map((branch) => (
        <BranchCard key={branch?.id} branch={branch} branches={branches} handleBranchesRefetch={handleBranchesRefetch} />
      ))}
    </div>
  );
};

export default BranchInfo;
