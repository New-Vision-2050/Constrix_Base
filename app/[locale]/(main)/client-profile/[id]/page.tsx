import ClientProfileModule from "@/modules/client-profile";
import { ClientProfileData } from "./types";
import { notFound } from "@i18n/navigation";
import { baseApi } from "@/config/axios/instances/base";
import { baseURL } from "@/config/axios-config";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withServerPermissionsPage from "@/lib/permissions/server/withServerPermissionsPage";

// Enable static generation with dynamic params
export const dynamicParams = true;

async function ClientProfileDetailPage({
  params,
}: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id } = await params;

  // Fetch user data with the provided ID
  const userData = await fetchUserData(id);

  // If user not found, show 404
  if (!userData) {
    notFound();
  }

  return <ClientProfileModule profileData={userData} />;
}

// Opened from the clients and brokers sections, which a company names itself
export default withServerPermissionsPage(ClientProfileDetailPage, [
  [
    PERMISSIONS.user.view,
    (permissions) =>
      permissions.some(({ key }) => /^DYNAMIC\..+_VIEW$/.test(key)),
  ],
]);

async function fetchUserData(
  userId: string
): Promise<ClientProfileData | null> {
  try {
    const response = await baseApi.get(`${baseURL}/users/${userId}`);
    return response.data.payload;
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
}
