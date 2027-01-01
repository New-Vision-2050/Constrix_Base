import type { CanCheckArguments } from "@/lib/permissions/can";

export type SystemTab = {
  id: string;
  title: string;
  icon?: JSX.Element;
  content: React.ReactNode;
  /** When set, the host UI may render a second tab row while this tab is active. */
  nestedTabs?: SystemTab[];
  /** What the tab needs, as in `can`. Filter with `usePermittedTabs`. */
  permission?: CanCheckArguments;
};
