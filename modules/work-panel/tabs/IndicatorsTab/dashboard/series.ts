import { useTheme } from "@mui/material";

// Validated categorical order (blue, orange, aqua, yellow, magenta, green, violet, red);
// the dark column is the same hues stepped for dark surfaces. Assigned in order, never cycled.
const SERIES_LIGHT = [
  "#257de0",
  "#f47230",
  "#00b894",
  "#f2a600",
  "#ee7fac",
  "#008a17",
  "#6a4ce2",
  "#ec4647",
];
const SERIES_DARK = [
  "#338ced",
  "#e76624",
  "#00a888",
  "#d28e05",
  "#e24d8b",
  "#0aac23",
  "#9887ef",
  "#eb6263",
];

export const MAX_SERIES = SERIES_LIGHT.length;

export function useSeriesColors() {
  const { palette } = useTheme();
  return palette.mode === "dark" ? SERIES_DARK : SERIES_LIGHT;
}
