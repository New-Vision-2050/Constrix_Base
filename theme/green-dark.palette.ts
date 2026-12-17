import { PaletteOptions } from "@mui/material";

export const GreenDarkPalette: PaletteOptions = {
  mode: "dark",
  primary: {
    main: "#54C08A",
    // Filled buttons use this shade so white text keeps 4.5:1 contrast
    dark: "#2f855a",
    contrastText: "#FFFFFF",
  },
  info: {
    main: "#88D8AD",
    contrastText: "#FFFFFF",
  },
  background: {
    default: "#092A1E",
    darkest: "#000000",
    paper: "#104631",
    medTransparent: "rgba(16, 70, 49, 0.5)",
    card: "#14573A",
  },
  success: {
    main: "#54C08A",
  },
  text: {
    primary: "#FFFFFF",
    secondary: "#9DA4AE",
  },
};
