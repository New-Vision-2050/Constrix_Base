"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, Palette } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale, useTranslations } from "next-intl";
import {
  Box,
  Divider,
  IconButton,
  ListSubheader,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
} from "@mui/material";
import { useUiStyle } from "@/providers/ui-style-provider";
import { UiStyle } from "@/lib/ui-style";

const GREEN_SYSTEM_KEY = "green-system-mode";

const ToggleTheme = () => {
  const { setTheme, theme } = useTheme();
  const { uiStyle, setUiStyle } = useUiStyle();
  const t = useTranslations("Header");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const resolveGreenSystem = useCallback(() => {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    setTheme(prefersDark ? "green-dark" : "green-light");
  }, [setTheme]);

  useEffect(() => {
    const isGreenSystem = localStorage.getItem(GREEN_SYSTEM_KEY) === "true";
    if (!isGreenSystem) return;

    resolveGreenSystem();

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => resolveGreenSystem();
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [resolveGreenSystem]);

  const handleClose = () => setAnchorEl(null);

  const handleTheme = (value: string) => {
    localStorage.setItem(GREEN_SYSTEM_KEY, "false");
    setTheme(value);
    handleClose();
  };

  const handleStyle = (value: UiStyle) => {
    setUiStyle(value);
    handleClose();
  };

  const isGreen = theme === "green-light" || theme === "green-dark";
  const isDarkish =
    theme === "dark" || theme === "system" || theme === "green-dark";

  const colorOptions = [
    {
      key: "default",
      label: t("colorDefault"),
      swatch: "#ec4899",
      selected: !isGreen,
      onSelect: () =>
        handleTheme(
          isGreen
            ? theme === "green-dark"
              ? "dark"
              : "light"
            : theme || "dark",
        ),
    },
    {
      key: "green",
      label: t("colorGreen"),
      swatch: "#25935F",
      selected: isGreen,
      onSelect: () => handleTheme(isDarkish ? "green-dark" : "green-light"),
    },
  ];

  const styleOptions: { key: UiStyle; label: string }[] = [
    { key: "modern", label: t("layoutModern") },
    { key: "classic", label: t("layoutClassic") },
  ];

  return (
    <>
      <Tooltip title={t("appearance")}>
        <IconButton
          onClick={(event) => setAnchorEl(event.currentTarget)}
          aria-label={t("appearance")}
          aria-haspopup="menu"
        >
          <Palette />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: isRtl ? "right" : "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: isRtl ? "right" : "left",
        }}
        slotProps={{ paper: { sx: { minWidth: 220, borderRadius: 2 } } }}
      >
        <ListSubheader sx={{ lineHeight: "32px", bgcolor: "transparent" }}>
          {t("layoutStyle")}
        </ListSubheader>
        {styleOptions.map((option) => (
          <MenuItem
            key={option.key}
            selected={uiStyle === option.key}
            onClick={() => handleStyle(option.key)}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ width: "100%" }}
            >
              <span>{option.label}</span>
              {uiStyle === option.key && <Check size={16} />}
            </Stack>
          </MenuItem>
        ))}
        <Divider />
        <ListSubheader sx={{ lineHeight: "32px", bgcolor: "transparent" }}>
          {t("colors")}
        </ListSubheader>
        {colorOptions.map((option) => (
          <MenuItem
            key={option.key}
            selected={option.selected}
            onClick={option.onSelect}
          >
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ width: "100%" }}
            >
              <Box
                sx={{
                  height: 12,
                  width: 12,
                  borderRadius: "50%",
                  background: option.swatch,
                  flexShrink: 0,
                }}
              />
              <Box component="span" sx={{ flex: 1 }}>
                {option.label}
              </Box>
              {option.selected && <Check size={16} />}
            </Stack>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default ToggleTheme;
