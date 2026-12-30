"use client";

import { type ReactNode } from "react";
import { Box, IconButton } from "@mui/material";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface SortableRowProps {
  id: string;
  disabled?: boolean;
  /** Receives the drag handle so the caller can place it inside its own header. */
  children: (handle: ReactNode) => ReactNode;
}

/** Wraps one row of a vertical dnd-kit sortable list and hands it a drag handle. */
export default function SortableRow({
  id,
  disabled,
  children,
}: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const handle = disabled ? null : (
    <IconButton
      size="small"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      onClick={(e) => e.stopPropagation()}
      aria-label="drag"
      sx={{ cursor: "grab", touchAction: "none", flexShrink: 0 }}
    >
      <DragIndicatorIcon fontSize="small" />
    </IconButton>
  );

  return (
    <Box
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        position: "relative",
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      {children(handle)}
    </Box>
  );
}
