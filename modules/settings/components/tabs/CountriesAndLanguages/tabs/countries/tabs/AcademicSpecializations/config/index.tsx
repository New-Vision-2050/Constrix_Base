"use client";

import { baseURL } from "@/config/axios-config";
import { academicSpecializationFormEditConfig } from "../components/form/editConfig";
import Execution from "@/app/[locale]/(main)/companies/cells/execution";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export const AcademicSpecializationsTableConfig = () => {
  const { can } = usePermissions();

  return {
    url: `${baseURL}/academic_specializations`,
    tableId: "academic-specializations-table",
    columns: [
      {
        key: "name",
        label: "اسم التخصص",
        sortable: true,
        searchable: true,
      },
      {
        key: "actions",
        label: "الإجراءات",
        render: (_: unknown, row: { id: string; name: string }) => (
          <Execution
            row={row}
            formConfig={academicSpecializationFormEditConfig}
            tableName="academic-specializations-table"
            buttonLabel="الإجراءات"
            showEdit={can(PERMISSIONS.academicData.update)}
            showDelete={can(PERMISSIONS.academicData.delete)}
          />
        ),
      },
    ],
    alwaysVisibleColumnKeys: ["name", "actions"],
    defaultVisibleColumnKeys: ["name", "actions"],
    allSearchedFields: [],
    defaultSortColumn: "id",
    defaultSortDirection: "asc" as const,
    enableSorting: true,
    enablePagination: true,
    defaultItemsPerPage: 5,
    enableSearch: true,
    // No export endpoint for this list
    enableExport: false,
    enableColumnSearch: true,
    searchFields: ["name"],
    searchParamName: "q",
    searchFieldParamName: "fields",
    allowSearchFieldSelection: true,
  };
};
