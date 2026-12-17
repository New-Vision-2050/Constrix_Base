import { PaletteOptions } from "@mui/material";
import { green } from "@mui/material/colors";

export const DarkPalette: PaletteOptions = {
  mode: "dark",
  primary: {
    main: "#ec4899",
    // Filled buttons use this shade so white text keeps 4.5:1 contrast
    dark: "#db2777",
    contrastText: "#FFFFFF",
  },
  info: {
    main: "#8785A2",
    contrastText: "#FFFFFF",
  },
  background: {
    default: "#160A33",
    darkest: "#000000",
    paper: "#1E143E",
    medTransparent: "rgba(30, 41, 59, 0.5)",
    card: "#281B50",
  },
  success: {
    main: green.A400,
  },
  text: {
    primary: "#FFFFFF",
    secondary: "#A3A0B8",
  },
};
