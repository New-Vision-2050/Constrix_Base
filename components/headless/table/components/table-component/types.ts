import React from "react";
import { TableState } from "../..";
import type { ColumnGroupDef } from "../column-grouping";

export type ColumnDef<TRow> = {
  key: string; // Unique identifier for the column (used for sorting)
  name: string; // Display name for the column header
  sortable?: boolean; // Whether this column can be sorted
  align?: "left" | "center" | "right" | "justify"; // Alignment for header and body cells
  minWidth?: number; // Minimum column width in px (default: DEFAULT_COLUMN_MIN_WIDTH)
  defaultHidden?: boolean; // Hidden until the user turns it on from the columns menu
  render: (
    row: TRow,
    index: number,
    column: ColumnDef<TRow>
  ) => React.ReactNode;
};

export type LoadingOptions = {
  rows?: number; // Number of skeleton rows to display (default: 10)
};

export type SelectionConfig<TRow> = {
  selectedRows: TRow[]; // Array of selected row objects
  onSelectionChange: (selectedRows: TRow[]) => void; // Callback when selection changes
  getRowId?: (row: TRow) => string; // Function to get unique ID from row (default: uses index)
};

// Props when using state pattern
export type TablePropsWithState<TRow> = {
  state: TableState<TRow>;
  loadingOptions?: LoadingOptions;
  error?: unknown; // Load error: shows an error row with the API message instead of "no data"
  onRetry?: () => void; // Shows a retry button in the error row
  stickyHeader?: boolean; // Keep the header row(s) pinned to the top while the body scrolls (default: true; pass false to opt out)
  maxHeight?: number | string; // Constrains TableContainer height and enables its own scrollbar (default: "70vh" when stickyHeader is on, otherwise unset)
  enableDragScroll?: boolean; // Click-and-drag panning of the table body (default: true)
};

// Props when using individual props (backward compatibility)
export type TablePropsWithoutState<TRow> = {
  columns: ColumnDef<TRow>[];
  data: TRow[];
  sortBy?: string;
  sort?: "asc" | "desc";
  handleSort?: (key: string) => void;
  filtered?: boolean;
  loading?: boolean;
  loadingOptions?: LoadingOptions;
  error?: unknown; // Load error: shows an error row with the API message instead of "no data"
  onRetry?: () => void; // Shows a retry button in the error row
  selectable?: SelectionConfig<TRow>;
  pinnedColumnCount?: number;
  columnGroups?: ColumnGroupDef[];
  columnGroupMap?: Record<string, string>;
  stickyHeader?: boolean; // Keep the header row(s) pinned to the top while the body scrolls (default: true; pass false to opt out)
  maxHeight?: number | string; // Constrains TableContainer height and enables its own scrollbar (default: "70vh" when stickyHeader is on, otherwise unset)
  enableDragScroll?: boolean; // Click-and-drag panning of the table body (default: true)
  state?: never;
};

export type TableProps<TRow> =
  | TablePropsWithState<TRow>
  | TablePropsWithoutState<TRow>;
