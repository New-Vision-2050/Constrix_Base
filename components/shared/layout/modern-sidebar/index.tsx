"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  Copy,
  PanelRightClose,
  PanelRightOpen,
  Search,
  X,
} from "lucide-react";
import Link from "@i18n/link";
import { usePathname } from "@i18n/navigation";
import { cn } from "@/lib/utils";
import { Project } from "@/types/sidebar-menu";
import { UserRoleType } from "@/app/[locale]/(main)/client-profile/[id]/types";
import { useFinalSidebarProjects } from "@/hooks/use-sidebar-projects/use-all-sidebar-projects";
import { getPathnameWithoutLocale } from "@/hooks/use-sidebar-projects/utils";
import { useAuthStore } from "@/modules/auth/store/use-auth";
import useCurrentAuthCompany from "@/hooks/use-auth-company";
import useUserProfileData from "@/modules/user-profile/hooks/useUserProfileData";
import LogoPlaceholder from "@/public/images/logo-placeholder-image.png";
import ConstrixIcon from "@/public/icons/constrix";
import { AvatarGroup } from "../../avatar-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { getProgramIcon } from "./program-icon";
import { SubEntityIcon } from "./sub-entity-icon";

const COLLAPSED_KEY = "modern-sidebar-collapsed";

type ModernSidebarProps = {
  name?: string;
  serialNumber?: string;
  mainLogo?: string;
  userTypes: UserRoleType[];
  /** "drawer": rendered inside the phone drawer (always open, closes on navigation). */
  variant?: "desktop" | "drawer";
  onNavigate?: () => void;
};

function subEntityUrl(project: Project, sub: Project["sub_entities"][number]) {
  return sub.url || `/${project.slug}/${sub.slug}`;
}

function findProjectForPath(projects: Project[], path: string) {
  // A page can be listed under several programs; prefer the one named by the URL.
  const firstSegment = path.split("/").filter(Boolean)[0];
  const bySlug = projects.find(
    (project) =>
      project.slug === firstSegment &&
      project.sub_entities?.some(
        (sub) => sub.show && !!sub.url && isActiveUrl(sub.url, path),
      ),
  );
  if (bySlug) return bySlug;
  return (
    projects.find((project) => project.urls?.includes(path)) ??
    projects.find((project) =>
      project.sub_entities?.some(
        (sub) => !!sub.url && (sub.url === path || path.startsWith(sub.url)),
      ),
    )
  );
}

function isActiveUrl(url: string, path: string) {
  return url === path || (url.length > 1 && path.startsWith(`${url}/`));
}

/**
 * The sidebar of the new design: a rail of main programs, and a panel with the
 * selected program's pages and a search box that looks through every program.
 */
export function ModernSidebar({
  name,
  serialNumber,
  mainLogo,
  userTypes,
  variant = "desktop",
  onNavigate,
}: ModernSidebarProps) {
  const isDrawer = variant === "drawer";
  const t = useTranslations("Sidebar");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const pathname = usePathname();
  const path = getPathnameWithoutLocale(pathname);

  const { projects, isLoading, hasData } = useFinalSidebarProjects(userTypes);
  const routeProject = useMemo(
    () => findProjectForPath(projects, path),
    [projects, path],
  );

  const [selectedSlug, setSelectedSlug] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isDrawer) setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "true");
  }, [isDrawer]);

  // Follow the page the user is on.
  useEffect(() => {
    if (routeProject) setSelectedSlug(routeProject.slug);
  }, [routeProject]);

  const activeProject =
    projects.find((project) => project.slug === selectedSlug) ??
    routeProject ??
    projects[0];

  const user = useAuthStore((state) => state.user);
  const { data: companyRes } = useCurrentAuthCompany();
  const company = companyRes?.payload;
  const { data: profileData } = useUserProfileData(user?.id);
  const displayName = name || company?.name || t("CompanyName");
  const displaySerial = serialNumber || company?.serial_no;
  const userImageUrl = profileData?.image_url || user?.image_url;

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, String(!value));
      return !value;
    });
  };

  const selectProject = (project: Project) => {
    setSelectedSlug(project.slug);
    setQuery("");
    if (collapsed) toggleCollapsed();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `${displayName}\n${displaySerial ?? ""}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked by the browser; nothing to do.
    }
  };

  // With a search query, look through every program; otherwise list the selected one.
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = q ? projects : activeProject ? [activeProject] : [];
    return source
      .map((project) => ({
        project,
        items: (project.sub_entities ?? []).filter(
          (sub) => sub.show && (!q || sub.name.toLowerCase().includes(q)),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [projects, activeProject, query]);

  const loading = isLoading || !hasData;
  const tooltipSide = isRtl ? "left" : "right";
  const CollapseIcon = collapsed ? PanelRightOpen : PanelRightClose;

  return (
    <TooltipProvider delayDuration={200}>
      <aside
        className={cn(
          "shrink-0",
          isDrawer ? "flex h-full" : "sticky top-0 z-30 hidden h-svh md:flex",
        )}
        aria-label={t("mainPrograms")}
      >
        {/* Program rail */}
        <nav className="flex w-[84px] flex-col items-center gap-1 border-e border-sidebar-border bg-sidebar py-4">
          <div className="mb-3 flex size-11 items-center justify-center overflow-hidden rounded-xl bg-background">
            <Image
              src={mainLogo || LogoPlaceholder}
              alt={displayName}
              width={40}
              height={40}
              className="size-10 object-contain"
              priority
            />
          </div>

          <div className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto px-2">
            {loading &&
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-14 w-full rounded-xl bg-foreground/10"
                />
              ))}
            {!loading &&
              projects.map((project) => {
                const Icon = getProgramIcon(project.slug);
                const selected = project.slug === activeProject?.slug;
                return (
                  <Tooltip key={project.slug}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => selectProject(project)}
                        aria-pressed={selected}
                        className={cn(
                          "group flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "bg-primary-solid text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                        )}
                      >
                        <Icon className="size-5" strokeWidth={1.8} />
                        <span className="line-clamp-2 text-[11px] font-medium leading-tight">
                          {project.name}
                        </span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side={tooltipSide}>
                      {project.name}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
          </div>

          {!isDrawer && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label={collapsed ? t("expandPanel") : t("collapsePanel")}
                  aria-expanded={!collapsed}
                  className="mt-2 flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CollapseIcon
                    className={cn("size-5", !isRtl && "-scale-x-100")}
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent side={tooltipSide}>
                {collapsed ? t("expandPanel") : t("collapsePanel")}
              </TooltipContent>
            </Tooltip>
          )}
        </nav>

        {/* Pages panel */}
        <div
          className={cn(
            "flex flex-col overflow-hidden border-e border-sidebar-border bg-sidebar/60 backdrop-blur transition-[width] duration-200 ease-out",
            collapsed ? "w-0 border-e-0" : "w-64",
          )}
        >
          <div className="w-64 px-4 pb-3 pt-5">
            <p className="truncate text-base font-bold text-foreground">
              {activeProject?.name}
            </p>
            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <span className="truncate">{displayName}</span>
              {displaySerial && (
                <>
                  <span aria-hidden>·</span>
                  <span className="shrink-0">{displaySerial}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    title={t("CopyCompanyInfo")}
                    aria-label={t("CopyCompanyInfo")}
                    className="shrink-0 rounded p-1 hover:bg-foreground/5"
                  >
                    {copied ? (
                      <Check className="size-3" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </button>
                </>
              )}
            </div>

            <label className="relative mt-4 block">
              <span className="sr-only">{t("searchMenu")}</span>
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchMenu")}
                className="h-10 w-full rounded-lg border border-input bg-background ps-9 pe-8 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="clear"
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
          </div>

          <div className="w-64 flex-1 overflow-y-auto px-3 pb-4">
            {loading && (
              <div className="space-y-2 px-1">
                {Array.from({ length: 7 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className="h-10 w-full rounded-lg bg-foreground/10"
                  />
                ))}
              </div>
            )}

            {!loading && sections.length === 0 && (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                {t("noMenuResults")}
              </p>
            )}

            {!loading &&
              sections.map(({ project, items }) => (
                <div key={project.slug} className="mb-3">
                  {query && (
                    <p className="px-2 pb-1 pt-2 text-xs font-semibold text-muted-foreground">
                      {project.name}
                    </p>
                  )}
                  <ul className="space-y-0.5">
                    {items.map((sub) => {
                      const url = subEntityUrl(project, sub);
                      const active = sub.isActive || isActiveUrl(url, path);
                      return (
                        <li key={`${project.slug}-${sub.name}`}>
                          <Link
                            href={url}
                            onClick={() => {
                              setSelectedSlug(project.slug);
                              onNavigate?.();
                            }}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              sub.indent && "ps-8",
                              active
                                ? "bg-primary/10 font-semibold text-primary"
                                : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground",
                            )}
                          >
                            {active && (
                              <span
                                aria-hidden
                                className="absolute inset-y-2 start-0 w-1 rounded-full bg-primary"
                              />
                            )}
                            <span className="flex size-5 shrink-0 items-center justify-center [&_svg]:size-[18px]">
                              <SubEntityIcon icon={sub.icon} />
                            </span>
                            <span className="truncate">{sub.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
          </div>

          <div className="w-64 border-t border-sidebar-border p-3">
            <div className="flex items-center gap-3 rounded-lg px-2 py-1.5">
              <AvatarGroup
                fullName={user?.name ?? ""}
                alt={user?.name ?? ""}
                src={userImageUrl}
              />
              <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                {user?.name}
              </p>
              <ConstrixIcon width={28} className="shrink-0 opacity-80" />
            </div>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}

export default ModernSidebar;
