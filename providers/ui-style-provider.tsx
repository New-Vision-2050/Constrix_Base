"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { UI_STYLE_COOKIE, UiStyle } from "@/lib/ui-style";

type UiStyleContextValue = {
  uiStyle: UiStyle;
  setUiStyle: (style: UiStyle) => void;
};

const UiStyleContext = createContext<UiStyleContextValue>({
  uiStyle: "classic",
  setUiStyle: () => {},
});

export function UiStyleProvider({
  initialStyle,
  children,
}: {
  initialStyle: UiStyle;
  children: React.ReactNode;
}) {
  const [uiStyle, setUiStyleState] = useState<UiStyle>(initialStyle);

  const setUiStyle = useCallback((style: UiStyle) => {
    setUiStyleState(style);
    // Cookie so the server renders the chosen layout on the next load (no flash).
    document.cookie = `${UI_STYLE_COOKIE}=${style}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.dataset.ui = style;
  }, []);

  const value = useMemo(() => ({ uiStyle, setUiStyle }), [uiStyle, setUiStyle]);

  return <UiStyleContext.Provider value={value}>{children}</UiStyleContext.Provider>;
}

export function useUiStyle() {
  return useContext(UiStyleContext);
}
