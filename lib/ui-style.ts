export const UI_STYLE_COOKIE = "ui-style";

/**
 * classic: the original layout (floating header, program dropdown in the sidebar).
 * modern: the new layout (program rail + searchable sub-program panel, flush header).
 */
export type UiStyle = "classic" | "modern";

export function parseUiStyle(value: string | undefined | null): UiStyle {
  return value === "modern" ? "modern" : "classic";
}
