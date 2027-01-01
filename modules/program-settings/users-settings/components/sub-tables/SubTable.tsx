"use client";
import { TableBuilder } from "@/modules/table";
import React from "react";
import { SubTableConfig } from "../../config/SubTableConfig";
import { SheetFormBuilder } from "@/modules/form-builder";
import { Button } from "@/components/ui/button";
import { CreateUserFormConfig } from "../../config/CreateUserFormConfig";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import Can from "@/lib/permissions/client/Can";

const SubTables = () => {
  const slug = "users";
  const { can } = usePermissions();
  return (
    <TableBuilder
      config={SubTableConfig(slug, can)}
      searchBarActions={
        <div className="flex items-center gap-3">
          <Can check={[PERMISSIONS.subEntity.create]}>
            <SheetFormBuilder
              config={CreateUserFormConfig(slug)}
              trigger={<Button>إنشاء جدول</Button>}
            />
          </Can>
        </div>
      }
    />
  );
};

export default SubTables;
