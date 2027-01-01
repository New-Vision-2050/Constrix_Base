import UserProfileBankingDataReview from "./review-mode";
import BankingDataSectionEditMode from "./edit-mode";
import { BankAccount } from "@/modules/user-profile/types/bank-account";
import TabTemplate from "@/components/shared/TabTemplate/TabTemplate";
import { apiClient } from "@/config/axios-config";
import { useUserBankingDataCxt } from "../context";
import { useModal } from "@/hooks/use-modal";
import ErrorDialog from "@/components/shared/error-dialog";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { DropdownItemT } from "@/components/shared/IconBtnDropdown";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";
import Can from "@/lib/permissions/client/Can";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { resolveApiMessage } from "@/lib/resolve-api-message";
import { useTranslations } from "next-intl";

type PropsT = { bank: BankAccount };

export default function BankSection({ bank }: PropsT) {
  const { can } = usePermissions();
  const canUpdate = can(PERMISSIONS.profile.bankInfo.update);
  const canDelete = can(PERMISSIONS.profile.bankInfo.delete);
  const t = useTranslations("UserProfile.nestedTabs.bankingData");
  // declare and define component state & vars
  const [menuItems, setMenuItems] = useState<DropdownItemT[]>([]);
  const [isOpen, handleOpen, handleClose] = useModal();
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const { bankAccounts, handleRefreshBankingData, bankTypes } =
    useUserBankingDataCxt();

  // ** handle side effects
  useEffect(() => {
    if (!bankAccounts || !bankTypes) return;
    // set menu items based on bank accounts and types
    const changeType = canUpdate
      ? bankTypes.map((type) => ({
          title: type.name,
          onClick: () => {
            handleUpdateBankType(type.id);
          },
        }))
      : [];
    const deleteBank = {
      title: t("deleteBank"),
      onClick: () => {
        if (bankAccounts.length === 1) handleOpen();
        else setOpenDeleteDialog(true);
      },
    };
    setMenuItems(canDelete ? [...changeType, deleteBank] : changeType);
  }, [bankAccounts, bankTypes, canDelete, canUpdate, t]);

  // declare and define component methods
  const handleDeleteBank = async () => {
    await apiClient
      .delete(`/bank_accounts/${bank?.id}`)
      .then(() => {
        handleRefreshBankingData();
      })
      .catch((err) => {
        toast.error(resolveApiMessage(err, t("bankSaveFailed")));
      });
  };

  const handleUpdateBankType = async (typeId: string) => {
    try {
      await apiClient.put(`/bank_accounts/${bank?.id}/type`, {
        type_id: typeId,
      });
      // refresh banking data after update
      handleRefreshBankingData();
      toast.success(t("bankTypeUpdatedSuccess"));
    } catch (err) {
      toast.error(resolveApiMessage(err, t("bankSaveFailed")));
    }
  };

  // return ui
  return (
    <>
      <Can check={[PERMISSIONS.profile.bankInfo.view]}>
        <TabTemplate
          title={bank?.bank_name ?? t("bankAccount")}
          reviewMode={<UserProfileBankingDataReview bank={bank} />}
          editMode={<BankingDataSectionEditMode bank={bank} />}
          settingsBtn={{
            items: menuItems,
            disabledEdit: !canUpdate,
            showMenu: canUpdate || canDelete,
          }}
        />
      </Can>
      <ErrorDialog
        isOpen={isOpen}
        handleClose={handleClose}
        desc={t("cannotDeleteDefaultBank")}
      />
      <ConfirmationDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        onConfirm={handleDeleteBank}
        description={t("confirmDeleteBank")}
      />
    </>
  );
}
