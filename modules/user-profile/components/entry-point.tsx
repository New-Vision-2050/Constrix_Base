import UserProfileTabs from "../components/tabs";
import StatisticsCardsSection from "../components/statistics-cards";
import { useUserProfileCxt } from "../context/user-profile-cxt";
import UserProfileHeader, { ProfileSubItem } from "@/components/shared/profile-header";
import UploadProfileImageDialog from "@/components/shared/upload-profile-image";
import { useState } from "react";
import uploadProfileImage from "@/modules/dashboard/api/upload-profile-image";
import validateProfileImage from "@/modules/dashboard/api/validate-image";
import { useTranslations } from "next-intl";
import { MapPinIcon } from "lucide-react";
import BackpackIcon from "@/public/icons/backpack";
import CalendarRangeIcon from "@/public/icons/calendar-range";
import ProfileRoleSelector from "@/modules/client-profile/components/ProfileRoleSelector";
import { useConnectionDataCxt } from "./tabs/user-contract/tabs/PersonalData/components/content-manager/connectionDataSection/context/ConnectionDataCxt";
import { useFunctionalContractualCxt } from "./tabs/user-contract/tabs/FunctionalAndContractualData/context";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { useAuthStore } from "@/modules/auth/store/use-auth";



export default function UserProfileEntryPoint({ userId, companyId }: { userId: string, companyId: string }) {
  // declare and define component state
  const t = useTranslations("UserProfile.header.uploadPhoto");
  const [openDialog, setOpenDialog] = useState(false);
  const { user, isLoading, userPersonalData, handleUpdateImage, userId: profileUserId, tab1 } =
    useUserProfileCxt();
  const photoUserId = profileUserId ?? userId;
  // Everyone may change their own photo; someone else's is part of their data.
  const { can } = usePermissions();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const canChangePhoto =
    String(currentUserId) === String(photoUserId) ||
    can(PERMISSIONS.profile.personalInfo.update);
  
  const { userContactData } = useConnectionDataCxt();
  const { userEmploymentContractData } =
  useFunctionalContractualCxt();
  const subItems: ProfileSubItem[] = [
    {
      label: t("branch"),
      icon: <MapPinIcon />,
      value: user?.branch ?? "-",
    },
    {
      label: t("jobTitle"),
      icon: <BackpackIcon />,
      value: user?.job_title ?? "-",
    },
    {
      label: t("address"),
      icon: <MapPinIcon />,      
      value: userContactData?.address ?? "-",
    },
    {
      label: t("appointmentDate"),
      icon: <CalendarRangeIcon />,
      value: userEmploymentContractData?.start_date ?? "-",
    },
  ];

  return (
    <div className="flex flex-col gap-12  p-12">
      {/* tab bar first; image section + widgets show only on عقد العمل, then tab panels */}
      <UserProfileTabs userId={userId} companyId={companyId}>
        {tab1 === "edit-mode-tabs-contract" && (
          <div className="flex flex-col gap-12 py-6">
            {/* header */}
            <UserProfileHeader
              imgSrc={user?.image_url}
              loading={isLoading}
              name={
                userPersonalData?.is_default == 1
                  ? userPersonalData?.nickname
                  : userPersonalData?.name
              }
              subItems={subItems}
              job_title={user?.job_title}
              branch={user?.branch ?? ""}
              address={userContactData?.address ?? ""}
              date_appointment={user?.date_appointment}
              setOpenUploadImgDialog={canChangePhoto ? setOpenDialog : undefined}
              actionSlot={<ProfileRoleSelector id={userPersonalData?.id ?? ''} userTypes={userPersonalData?.user_types ?? []} readonly={false} />}
            >
              <UploadProfileImageDialog
                title={t("title")}
                open={openDialog}
                setOpen={setOpenDialog}
                validateImageFn={(file) => validateProfileImage(file, photoUserId)}
                uploadImageFn={(file) => uploadProfileImage(file, photoUserId)}
                onSuccess={(url: string) => {
                  handleUpdateImage(url);
                }}
              />
            </UserProfileHeader>

            <StatisticsCardsSection />
          </div>
        )}
      </UserProfileTabs>
    </div>
  );
}
