import type { SxProps } from "@mui/material/styles";
import { ColumnDef } from "../table-component/types";
import { TableParams } from "../table-params/types";
import { ColumnVisibilityState } from "../column-visibility";
import { ColumnPinningState } from "../column-pinning";
import { ColumnOrderState } from "../column-order";
import { ColumnGroupDef, ColumnGroupingState } from "../column-grouping";

export type ColumnOrderBag<TRow> = {
  columnOrder: ColumnOrderState;
  orderedColumns: ColumnDef<TRow>[];
  moveColumn: (activeKey: string, overKey: string) => void;
  setColumnOrder: (order: ColumnOrderState) => void;
  resetColumnOrder: () => void;
};

export type ColumnVisibilityBag<TRow> = {
  columnVisibility: ColumnVisibilityState;
  toggleColumn: (columnKey: string) => void;
  showAllColumns: () => void;
  hideAllColumns: () => void;
  resetColumnVisibility: () => void;
  visibleColumns: ColumnDef<TRow>[];
  allColumns: ColumnDef<TRow>[];
  visibleCount: number;
  totalCount: number;
  hasHiddenColumns: boolean;
};

export type ColumnPinningBag<TRow> = {
  pinnedKeys: ColumnPinningState;
  isPinned: (columnKey: string) => boolean;
  togglePin: (columnKey: string) => void;
  clearPinnedColumns: () => void;
  pinnedColumns: ColumnDef<TRow>[];
  canPinMore: boolean;
  maxPinned: number;
};

// Not parameterized by TRow: grouping is keyed purely by column key/id, not
// by row shape, unlike the other (per-column-def) bags above.
export type ColumnGroupingBag = {
  groups: ColumnGroupDef[];
  columnGroupMap: ColumnGroupingState["columnGroupMap"];
  groupIdForColumn: (columnKey: string) => string | undefined;
  createGroup: (
    name: string,
    backgroundColor?: string,
    textColor?: string,
  ) => string;
  renameGroup: (id: string, name: string) => void;
  setGroupColors: (id: string, backgroundColor: string, textColor: string) => void;
  deleteGroup: (id: string) => void;
  moveColumnToGroup: (
    columnKey: string,
    targetGroupId: string | null,
    beforeKey?: string,
  ) => void;
  moveGroupBlock: (groupId: string, beforeKey: string | null) => void;
};

// ============================================================================
// Table State Types (After Query)
// ============================================================================

export type TableStateV2Options<TRow> = {
  // Data from query
  data: TRow[];
  columns: ColumnDef<TRow>[];

  // Pagination info from backend
  totalPages: number;
  totalItems?: number;

  // Params from useTableParams
  params: TableParams;

  // Selection
  selectable?: boolean;
  getRowId?: (row: TRow) => string;

  // Row styling
  getRowSx?: (row: TRow, index: number) => SxProps | undefined;

  // Search
  searchable?: boolean;

  // Column Visibility
  columnVisibility?: ColumnVisibilityBag<TRow>;

  // Column Pinning
  columnPinning?: ColumnPinningBag<TRow>;

  // Column Order
  columnOrder?: ColumnOrderBag<TRow>;

  // Column Grouping
  columnGrouping?: ColumnGroupingBag;

  // Loading & Filtering
  loading?: boolean;
  filtered?: boolean;
  // Load error (e.g. react-query `error`) and retry (e.g. `refetch`)
  error?: unknown;
  onRetry?: () => void;

  // Actions
  onExport?: (selectedRows: TRow[]) => void | Promise<void>;
  /** Keep the export button enabled even when no rows are selected. */
  exportWithoutSelection?: boolean;
  onDelete?: (selectedRows: TRow[]) => void | Promise<void>;
};

export type TableStateV2<TRow> = {
  // Table-specific state
  table: {
    columns: ColumnDef<TRow>[];
    data: TRow[]; // With sticky selected rows
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    loading: boolean;
    filtered: boolean;
    error?: unknown;
    onRetry?: () => void;
    handleSort: (key: string) => void;
    selectable: boolean;
    searchable: boolean;
    getRowSx?: (row: TRow, index: number) => SxProps | undefined;
    // Number of leading columns (in `columns`) that are pinned/fixed
    pinnedColumnCount: number;
  };

  // Column Visibility state (optional, only if prefix provided)
  columnVisibility?: ColumnVisibilityBag<TRow>;

  // Column Pinning state (optional, only if prefix provided)
  columnPinning?: ColumnPinningBag<TRow>;

  // Column Order state (optional, only if prefix provided)
  columnOrder?: ColumnOrderBag<TRow>;

  // Column Grouping state (optional, only if prefix provided)
  columnGrouping?: ColumnGroupingBag;

  // Pagination state
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    setPage: (page: number) => void;
    setLimit: (limit: number) => void;
    nextPage: () => void;
    prevPage: () => void;
    canNextPage: boolean;
    canPrevPage: boolean;
    paginatedData: TRow[]; // Same as table.data (for backward compatibility)
  };

  // Search state
  search: {
    search: string;
    setSearch: (search: string) => void;
  };

  // Selection state
  selection: {
    selectedRows: TRow[];
    setSelectedRows: (rows: TRow[]) => void;
    clearSelection: () => void;
    selectAll: () => void;
    hasSelection: boolean;
    selectedCount: number;
    isRowSelected: (row: TRow) => boolean;
    toggleRow: (row: TRow) => void;
    isRowFromOtherPage: (row: TRow) => boolean;
    getRowKey: (row: TRow) => string;
  };

  // Actions
  actions: {
    onExport?: () => void | Promise<void>;
    onDelete?: () => void | Promise<void>;
    canExport: boolean;
    /** True when export is enabled without a selection (rendered as a primary button). */
    exportAlwaysEnabled?: boolean;
    canDelete: boolean;
  };
};
