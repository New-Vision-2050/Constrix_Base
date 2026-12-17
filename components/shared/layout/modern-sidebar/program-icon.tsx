import {
  Briefcase,
  Building2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  LucideIcon,
  MonitorSmartphone,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Handshake,
  Users,
} from "lucide-react";
import { SUPER_ENTITY_SLUG } from "@/constants/super-entity-slug";

const PROGRAM_ICONS: Record<string, LucideIcon> = {
  "work-panel": LayoutDashboard,
  [SUPER_ENTITY_SLUG.COMPANY]: Building2,
  [SUPER_ENTITY_SLUG.USERS]: Users,
  [SUPER_ENTITY_SLUG.SETTINGS]: Settings,
  [SUPER_ENTITY_SLUG.HRM]: Briefcase,
  [SUPER_ENTITY_SLUG.PM]: FolderKanban,
  [SUPER_ENTITY_SLUG.POWERS]: ShieldCheck,
  [SUPER_ENTITY_SLUG.ECOMMERCE]: ShoppingBag,
  [SUPER_ENTITY_SLUG.CRM]: Handshake,
  [SUPER_ENTITY_SLUG.STORES]: Store,
  [SUPER_ENTITY_SLUG.DOCS_LIBRARY]: FileText,
  [SUPER_ENTITY_SLUG.CMS]: MonitorSmartphone,
};

export function getProgramIcon(slug: string | undefined): LucideIcon {
  return (slug && PROGRAM_ICONS[slug]) || LayoutGrid;
}
