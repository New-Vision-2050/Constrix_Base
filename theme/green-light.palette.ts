import { PaletteOptions } from "@mui/material";

export const GreenLightPalette: PaletteOptions = {
  mode: "light",
  primary: {
    main: "#25935F",
    // Filled buttons use this shade so white text keeps 4.5:1 contrast
    dark: "#1f7a4f",
    contrastText: "#FFFFFF",
  },
  secondary: {
    main: "#6C737F",
    lightest: "#6C737F33",
  },
  background: {
    default: "#F3F4F8",
    paper: "#f2f2f2",
  },
  success: {
    main: "#54C08A",
  },
  text: {
    primary: "#111927",
    secondary: "#6C737F",
  },
};
