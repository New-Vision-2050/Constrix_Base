"use client";

import { useModal } from "@/hooks/use-modal";
import { Camera } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ChangeLogo from "../change-logo";
import Image from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { cn } from "@/lib/utils";

const CompanyLogo = ({
  companyId,
  logo,
  isPending,
}: {
  /** Resolved from current company when URL has no `[company_id]` segment */
  companyId?: string;
  logo: string | undefined;
  isPending: boolean;
}) => {
  const [isOpen, handleOpen, handleClose] = useModal();
  const { can } = usePermissions();
  const canChangeLogo = can(PERMISSIONS.companyProfile.officialData.update);

  return (
    <>
      <div
        onClick={canChangeLogo ? handleOpen : undefined}
        className={cn(
          "w-[180px] shrink-0 h-[100px] text-background rounded-md text-center flex flex-col items-center justify-center overflow-hidden self-start",
          canChangeLogo && "cursor-pointer",
        )}
      >
        {isPending ? (
          <Skeleton className="w-full h-full" />
        ) : (
          <>
            {logo ? (
              <Image
                src={logo}
                alt="company-logo"
                width={180}
                height={100}
                className="object-contain w-full h-full"
              />
            ) : (
              <div className="w-full h-full bg-foreground flex flex-col items-center justify-center">
                <Camera className="w-6 h-6 text-background mb-2" />
                <span className="text-sm leading-tight">لا يلزم تحميل</span>
                <span className="text-sm leading-tight">لوجو الشركة</span>
              </div>
            )}
          </>
        )}
      </div>

      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          open ? handleOpen() : handleClose();
        }}
      >
        <DialogContent withCrossButton className="max-w-2xl p-8 gap-10">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-center">
              إضافة صورة
            </DialogTitle>
          </DialogHeader>
          <ChangeLogo companyId={companyId} handleClose={handleClose} />
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CompanyLogo;
