import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { baseURL } from "@/config/axios-config";
import { TableConfig } from "@/modules/table";
import { EditIcon, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { OrderStatusChip } from "../components/OrderStatusChip";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";

interface RequestRow {
  order_serial: string;
  order_id: string;
  customer_name: string;
  customer_phone: string;
  order_date: string;
  order_number: string;
  order_status: {
    order_status: string;
    payment_status: string;
  };
  total_price: string;
  actions: string;
}

type Params = {
  onEdit?: (id: string) => void;
  onAddRequest?: (id: string) => void;
};

export const useRequestsTableConfig: (params?: Params) => TableConfig = (
  params
) => {
  const { can } = usePermissions();
  const tCommon = useTranslations("labels");
  const t = useTranslations("requests.table");

  return {
    tableId: "requests-list-table",
    url: `${baseURL}/ecommerce/dashboard/orders`,
    enableExport: can(PERMISSIONS.ecommerce.order.export),
    deleteUrl: `${baseURL}/ecommerce/dashboard/orders`,
    columns: [
      {
        key: "order_serial",
        label: t("orderSerial"),
        sortable: true,
      },
      {
        key: "order_date",
        label: t("orderDate"),
        sortable: true,
        render: (_: unknown, row: RequestRow) => (
          <span className="text-sm">{row.order_date || "-"}</span>
        ),
      },
      {
        key: "order_number",
        label: t("orderNumber"),
        sortable: false,
      },

      {
        key: "total_price",
        label: t("totalAmount"),
        sortable: false,
        render: (_: unknown, row: RequestRow) => (
          <span className="text-sm">{`SAR ${row.total_price}` || "-"}</span>
        ),
      },
      {
        key: "order_status",
        label: t("status"),
        sortable: false,
        render: (_: unknown, row: RequestRow) => (
          <OrderStatusChip status={row.order_status.order_status} />
        ),
      },
    ],
    executions: [
      // (row) => (
      //   <DropdownMenuItem onSelect={() => params?.onAddRequest?.(row.id)}>
      //     <>
      //       <Plus />
      //       {tCommon("add")}
      //     </>
      //   </DropdownMenuItem>
      // ),
      (row) => (
        <DropdownMenuItem disabled={!can([PERMISSIONS.ecommerce.order.updateStatus, PERMISSIONS.ecommerce.order.update])} onSelect={() => params?.onEdit?.(row.id)}>
          <>
            <EditIcon />
            {tCommon("edit")}
          </>
        </DropdownMenuItem>
      ),
    ],
    executionConfig: {
      canDelete: can(PERMISSIONS.ecommerce.order.delete),
    },
  };
};
