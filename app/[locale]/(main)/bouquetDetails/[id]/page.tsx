"use client";

import PermissionsBouquet from "@/modules/bouquet/components/permissions";
import { useParams } from "@i18n/navigation";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import withPermissionsPage from "@/lib/permissions/client/withPermissionsPage";

function BouquetDetailsPage() {
  const params = useParams();
  const id = params?.id as string;

  return (
    <>
      <PermissionsBouquet packageId={id} />
    </>
  );
}

export default withPermissionsPage(BouquetDetailsPage, [
  [PERMISSIONS.package.view, PERMISSIONS.package.update],
]);
