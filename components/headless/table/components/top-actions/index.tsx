import React, { useState } from "react";
import { Box, Button, Stack } from "@mui/material";
import { FileDownload, Delete, ViewColumn } from "@mui/icons-material";
import { useTranslations } from "next-intl";
import { TableStateV2 as TableState } from "../table-state-v2/types";
import { ColumnVisibilityDialog } from "../column-visibility/ColumnVisibilityDialog";

// ============================================================================
// TopActions Component
// ============================================================================

export type TopActionsProps<TRow> = {
  state: TableState<TRow>;
  customActions?: React.ReactNode;
  searchComponent?: React.ReactNode;
  children?: React.ReactNode;
};

export function createTopActionsComponent<TRow>(
  SearchComponent: React.ComponentType<{
    search: {
      search: string;
      setSearch: (search: string) => void;
    };
    placeholder?: string;
  }>,
) {
  const TopActionsComponent = ({
    state,
    customActions,
    searchComponent,
    children,
  }: TopActionsProps<TRow>) => {
    const {
      actions,
      columnVisibility,
      columnPinning,
      columnOrder,
      columnGrouping,
    } = state;
    const t = useTranslations("Table");
    const [columnDialogOpen, setColumnDialogOpen] = useState(false);

    // Use provided searchComponent, or default Search if searchable
    const finalSearchComponent =
      searchComponent !== undefined ? (
        searchComponent
      ) : state.table.searchable ? (
        <SearchComponent search={state.search} />
      ) : null;

    return (
      <Stack spacing={2}>
        <Box>{children}</Box>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            // Wrap on narrow screens so the buttons stay visible instead of overflowing.
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box sx={{ flex: "1 1 240px", minWidth: 0 }}>
            {finalSearchComponent}
          </Box>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap", justifyContent: "flex-end" }}
          >
            {actions.onExport && (
              <div>
                <Button
                  variant={actions.exportAlwaysEnabled ? "contained" : "outlined"}
                  startIcon={<FileDownload />}
                  onClick={actions.onExport}
                  disabled={!actions.canExport}
                  color={actions.exportAlwaysEnabled ? "primary" : "info"}
                >
                  {t("Export")}
                </Button>
              </div>
            )}

            {actions.onDelete && (
              <div>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Delete />}
                  onClick={actions.onDelete}
                  disabled={!actions.canDelete}
                >
                  {t("Delete")}
                </Button>
              </div>
            )}
            {customActions}
            {columnVisibility && (
              <Button
                variant="outlined"
                startIcon={<ViewColumn />}
                onClick={() => setColumnDialogOpen(true)}
                sx={{
                  gap: 1,
                  "& .MuiButton-startIcon": { margin: 0 },
                }}
              >
                {t("Columns")}
              </Button>
            )}
          </Stack>
        </Box>

        {columnVisibility && (
          <ColumnVisibilityDialog
            open={columnDialogOpen}
            onClose={() => setColumnDialogOpen(false)}
            columns={columnVisibility.allColumns}
            columnVisibility={columnVisibility.columnVisibility}
            toggleColumn={columnVisibility.toggleColumn}
            showAllColumns={columnVisibility.showAllColumns}
            hideAllColumns={columnVisibility.hideAllColumns}
            resetColumnVisibility={columnVisibility.resetColumnVisibility}
            pinnedKeys={columnPinning?.pinnedKeys}
            isPinned={columnPinning?.isPinned}
            togglePin={columnPinning?.togglePin}
            canPinMore={columnPinning?.canPinMore}
            maxPinned={columnPinning?.maxPinned}
            onReorder={columnOrder?.moveColumn}
            groups={columnGrouping?.groups}
            groupIdForColumn={columnGrouping?.groupIdForColumn}
            createGroup={columnGrouping?.createGroup}
            renameGroup={columnGrouping?.renameGroup}
            setGroupColors={columnGrouping?.setGroupColors}
            deleteGroup={columnGrouping?.deleteGroup}
            moveColumnToGroup={columnGrouping?.moveColumnToGroup}
            moveGroupBlock={columnGrouping?.moveGroupBlock}
          />
        )}
      </Stack>
    );
  };

  return TopActionsComponent;
}
