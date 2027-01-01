"use client";

import FormFieldSet from "@/modules/user-profile/components/tabs/user-contract/tabs/components/FormFieldSet";
import InfoIcon from "@/public/icons/InfoIcon";
import { useState } from "react";
import DocsTable from "./docs-table";
import { useModal } from "@/hooks/use-modal";
import { SheetFormBuilder } from "@/modules/form-builder";
import { AddDocFormConfig } from "./add-doc-form-config";
import { CompanyDocument } from "@/modules/company-profile/types/company";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import SettingsIcon from "@/public/icons/settings";
import { useLocale } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/config/axios-config";
import { ServerSuccessResponse } from "@/types/ServerResponse";
import { Skeleton } from "@/components/ui/skeleton";
import withPermissions from "@/lib/permissions/client/withPermissions";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import Can from "@/lib/permissions/client/Can";
import DocsSettingsDialog from "./docs-settings-dialog";
import { useOfficialDocsData } from "../useOfficialDocsData";
import { useTranslations } from "next-intl";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";

const OfficialDocsSection = ({
  id,
  currentCompanyId,
}: {
  id?: string;
  currentCompanyId?: string;
}) => {
  const t = useTranslations("companyProfileLegalDataForm");
  const { can } = usePermissions();
  const { data, isPending, isSuccess, refetch } = useOfficialDocsData(
    id,
    currentCompanyId
  );

  const companyOfficialDocuments = data?.payload ?? [];

  const handleOfficialDocsRefetch = () => {
    refetch();
  };

  const locale = useLocale();
  const isRTL = locale === "ar";

  const [mode, setMode] = useState<"Preview" | "Edit">("Preview");
  const [isOpenAddDoc, handleOpenAddDoc, handleCloseAddDoc] = useModal();

  const [isOpenSettings, handleOpenSettings, handleCloseSettings] = useModal();

  const dropdownItems = [
    {
      label: t("addOfficialDocument"),
      onClick: handleOpenAddDoc,
      show: can(PERMISSIONS.companyProfile.officialDocument.create),
    },
    {
      label: t("documentSettings"),
      onClick: handleOpenSettings,
      show: can(PERMISSIONS.companyProfile.officialDocument.update),
    },
  ].filter((item) => item.show);

  return (
    <>
      {isPending && (
        <div className="border border-gray-500 rounded-2xl p-6 shadow-sm grid gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="w-full h-10" />
          ))}
        </div>
      )}

      {isSuccess && (
        <FormFieldSet
          title={t("officialDocuments")}
          valid={
            !!companyOfficialDocuments && companyOfficialDocuments.length > 0
          }
          secondTitle={
            <Can
              check={[
                [
                  PERMISSIONS.companyProfile.officialDocument.create,
                  PERMISSIONS.companyProfile.officialDocument.update,
                ],
              ]}
            >
              <DropdownMenu dir={isRTL ? "rtl" : "ltr"}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost">
                    <SettingsIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {dropdownItems.map((item, index) => (
                    <DropdownMenuItem
                      key={index}
                      onClick={() => item.onClick()}
                    >
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </Can>
          }
        >
          {!!companyOfficialDocuments && companyOfficialDocuments.length > 0 ? (
            <DocsTable
              companyOfficialDocuments={companyOfficialDocuments}
              id={id}
              onSuccess={handleOfficialDocsRefetch}
            />
          ) : (
            <div className="mx-auto w-64 rounded-md flex flex-col bg-background items-center justify-center gap-3 p-3">
              <InfoIcon additionClass="text-orange-500 " />
              <p className="text-center px-5">
                {t("mustAddAtLeastOneOfficialDocument")}
              </p>
            </div>
          )}
        </FormFieldSet>
      )}

      <SheetFormBuilder
        config={AddDocFormConfig(id, currentCompanyId, handleCloseAddDoc)}
        isOpen={isOpenAddDoc}
        onOpenChange={handleCloseAddDoc}
      />
      <DocsSettingsDialog open={isOpenSettings} onClose={handleCloseSettings} />
    </>
  );
};

export default OfficialDocsSection;
