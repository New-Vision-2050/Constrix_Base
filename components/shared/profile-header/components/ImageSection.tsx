"use client";

import { useTranslations } from "next-intl";
import { SetStateAction } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type PropsT = {
  loading: boolean;
  imgSrc?: string; // Optional image source URL for the profile picture
  uploadImageChildren?: React.ReactNode;
  setOpenUploadImgDialog?: React.Dispatch<SetStateAction<boolean>>;
};

/**
 * UserProfileHeaderImageSection Component
 *
 * This component displays a user's profile image if provided;
 * otherwise, it shows a placeholder with an upload hidden input.
 */
export default function UserProfileHeaderImageSection({
  loading,
  imgSrc,
  uploadImageChildren,
  setOpenUploadImgDialog,
}: PropsT) {
  // declare and define vars and state
  const t = useTranslations("UserProfile.header.placeholder");
  
  // handle loading state
  if (loading)
    return (
      <div className="w-44 h-44 bg-foreground/10 animate-pulse rounded-lg"></div>
    );

  return (
    <div className="bg-gray-50 border rounded-xl p-4 flex items-center justify-center">
      {imgSrc ? (
        <Image
          src={imgSrc}
          alt="Profile Background"
          width={128}
          height={128}
          className={cn(
            "rounded object-cover",
            setOpenUploadImgDialog && "cursor-pointer",
          )}
          onClick={() => setOpenUploadImgDialog?.(true)}
        />
      ) : (
        <label
          onClick={() => setOpenUploadImgDialog?.(true)}
          className={cn(
            "w-32 h-32 flex flex-col items-center justify-center text-black",
            setOpenUploadImgDialog && "cursor-pointer",
          )}
        >
          <i className="ri-camera-2-line text-2xl" />
          <p className="text-center text-sm mt-2">
            {t("image")}
          </p>
        </label>
      )}
      {Boolean(uploadImageChildren) && <>{uploadImageChildren}</>}
    </div>
  );
}
