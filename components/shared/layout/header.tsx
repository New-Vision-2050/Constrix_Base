import React from "react";
import ToggleLang from "./toggle-lang";
import ToggleTheme from "./toggle-them";
import ToggleMode from "./toggle-mode";
import Notification from "./notification";
import ProfileDrop from "./profile-drop";
import Breadcrumbs, { getRoutesMap } from "../breadcrumbs";
import { useLocale, useTranslations } from "next-intl";
import { Box, Stack, IconButton, useTheme, alpha } from "@mui/material";
import { Menu } from "lucide-react";
import { useUiStyle } from "@/providers/ui-style-provider";

interface HeaderProps {
  onMobileMenuClick?: () => void;
}

const Header = ({ onMobileMenuClick }: HeaderProps) => {
  const locale = useLocale();
  const theme = useTheme();
  const { uiStyle } = useUiStyle();
  const isModern = uiStyle === "modern";

  // Get the routes map based on the current language
  const t = useTranslations("breadcrumbs");
  const routesMap = getRoutesMap(locale, t);

  // Get theme-aware colors for glass-morphism effect
  const bgColor =
    theme.palette.mode === "dark"
      ? "rgba(30, 41, 59, 0.75)"
      : "rgba(248, 250, 252, 0.75)";
  const borderColor =
    theme.palette.mode === "dark"
      ? "rgba(148, 163, 184, 0.12)"
      : "rgba(203, 213, 225, 0.4)";

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        height: "64px",
        minWidth: 0,
        alignItems: "center",
        gap: 2,
        px: { xs: 1.5, md: 3 },
        ...(isModern
          ? {
              // New design: a flush bar that stays on top while the page scrolls.
              position: "sticky",
              top: 0,
              zIndex: 20,
              mb: 3,
              backgroundColor: alpha(theme.palette.background.default, 0.85),
              backdropFilter: "blur(12px)",
              borderBottom: `1px solid ${theme.palette.divider}`,
            }
          : {
              mx: { xs: 1, md: 3.5 },
              mb: 2.5,
              mt: 2,
              backgroundColor: "background.paper",
              backdropFilter: "blur(15px)",
              borderRadius: "12px",
              border: `1px solid ${borderColor}`,
              boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
              transition: "all 200ms ease-in-out",
              "&:hover": {
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
              },
            }),
      }}
    >
      <Stack
        direction="row"
        sx={{
          width: "100%",
          minWidth: 0,
          gap: 1,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Left side - Menu button + Breadcrumbs */}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: "center",
            minWidth: 0,
            flex: "1 1 auto",
          }}
        >
          <IconButton
            onClick={onMobileMenuClick}
            sx={{
              display: { xs: "flex", md: "none" },
              color: "inherit",
            }}
            size="small"
          >
            <Menu size={20} />
          </IconButton>
          <Box className="breadcrumbs-container" sx={{ minWidth: 0 }}>
            <Breadcrumbs
              homeLabel={t("home")}
              className="breadcrumbs-container"
              routesMap={routesMap}
            />
          </Box>
        </Stack>

        {/* Right side - Toggle buttons */}
        <Stack
          direction="row"
          spacing={{ xs: 0.25, md: 1 }}
          sx={{
            alignItems: "center",
            flexShrink: 0,
          }}
        >
          <ToggleLang />
          <ToggleMode />
          <Box sx={{ display: { xs: "none", sm: "flex" } }}>
            <ToggleTheme />
          </Box>
          <Notification />
          <ProfileDrop />
        </Stack>
      </Stack>
    </Box>
  );
};

export default Header;
