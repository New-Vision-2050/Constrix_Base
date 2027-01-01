"use client";

import { CanCheckArguments } from "../can";
import { usePermissions } from "./permissions-provider";

/**
 * Keeps the tabs this user may open. A tab says what it needs in `permission`,
 * with the same arguments as `can`. A tab without `permission` is shown to everyone.
 */
export function usePermittedTabs<T extends { permission?: CanCheckArguments }>(
  tabs: T[]
): Omit<T, "permission">[] {
  const { can } = usePermissions();

  return tabs
    .filter((tab) => !tab.permission || can(...tab.permission))
    .map(({ permission: _permission, ...tab }) => tab);
}

export default usePermittedTabs;
