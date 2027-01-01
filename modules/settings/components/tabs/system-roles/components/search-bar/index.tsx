"use client";
import { Input } from "@/components/ui/input";
import Can from "@/lib/permissions/client/Can";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { SetRoleForm } from "../set-role";

export default function RolesSearchSection() {
  return (
    <div className="w-full gap-2.5 pt-[26px] pr-[37px] pb-[26px] pl-[37px] rounded-[16px] bg-[hsl(var(--sidebar-background))] flex gap-4">
      <div className="flex-grow">
        <Input type="text" label="أسم الدور" />
      </div>

      <Can check={[PERMISSIONS.role.create]}>
        <SetRoleForm />
      </Can>
    </div>
  );
}
