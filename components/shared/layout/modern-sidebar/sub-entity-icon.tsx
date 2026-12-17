import React from "react";
import { tableIcon } from "@/modules/program-settings/users-settings/tableIcon";
import { Entity } from "@/types/sidebar-menu";

type IconKey = keyof typeof tableIcon;

function isValidIconKey(key: string): key is IconKey {
  return key in tableIcon;
}

/** Renders a sub-program icon in the current text color, whatever form the menu gives it in. */
export function SubEntityIcon({ icon }: { icon: Entity["icon"] }) {
  if (!icon) {
    return (
      <span
        aria-hidden
        className="block size-1.5 rounded-full bg-current opacity-50"
      />
    );
  }
  if (typeof icon !== "string") {
    const Icon = icon;
    return <Icon />;
  }
  if (isValidIconKey(icon)) {
    return React.createElement(tableIcon[icon], {
      style: { width: 18, height: 18, fill: "currentColor" },
    });
  }
  return (
    <span
      aria-hidden
      className="block size-1.5 rounded-full bg-current opacity-50"
    />
  );
}
