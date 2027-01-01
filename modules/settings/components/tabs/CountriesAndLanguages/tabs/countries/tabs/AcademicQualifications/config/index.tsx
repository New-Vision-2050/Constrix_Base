"use client";

import { baseURL } from "@/config/axios-config";
import { academicQualificationFormEditConfig } from "../components/form/editConfig";
import Execution from "@/app/[locale]/(main)/companies/cells/execution";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

export const AcademicQualificationsTableConfig = () => {
  const { can } = usePermissions();

  return {
    url: `${baseURL}/academic_qualifications`,
    tableId: "academic-qualifications-table",
    columns: [
      {
        key: "name",
        label: "اسم المؤهل",
        sortable: true,
        searchable: true,
      },
      {
        key: "actions",
        label: "الإجراءات",
        render: (_: unknown, row: { id: string; name: string }) => (
          <Execution
            row={row}
            formConfig={academicQualificationFormEditConfig}
            tableName="academic-qualifications-table"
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
