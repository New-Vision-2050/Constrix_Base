"use client";

import React, { useMemo } from "react";
import Link from "@i18n/link";
import { usePathname } from "@i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { BreadcrumbsProps, BreadcrumbItem } from "./types";
import { getRoutesMap } from "./routes-map";
import { SUPER_ENTITY_SLUG } from "@/constants/super-entity-slug";
import { isDisabledBreadcrumbSegment } from "./disabled-list";
import { useSidebarMenu } from "@/hooks/useSidebarMenu";
import { useBreadcrumbOptional } from "./BreadcrumbContext";

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  homeLabel,
  className = "",
  routesMap: customRoutesMap,
}) => {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("breadcrumbs");
  const { data } = useSidebarMenu();
  const breadcrumbContext = useBreadcrumbOptional();

  const dynamicRoutes = useMemo(() => {
    return data?.map((item) => {
      const sub_entities = item?.sub_entities ?? [];
      const sub_entities_routes = sub_entities.map((sub_entity) => {
        return {
          [sub_entity.slug]: sub_entity.name,
        };
      });
      return sub_entities_routes;
    });
  }, [data]);
  const dynamicRoutesNames = useMemo(() => {
    const flatRoutes = dynamicRoutes?.flat() || [];
    return Object.assign({}, ...flatRoutes);
  }, [dynamicRoutes]);

  // Get routes map based on current language and merge with dynamic routes
  const defaultRoutesMap = useMemo(() => {
    const staticRoutes = getRoutesMap(locale, t);
    return { ...staticRoutes, ...dynamicRoutesNames };
  }, [locale, t, dynamicRoutesNames]);

  // Merge custom routes map with default one
  const routesMap = { ...defaultRoutesMap, ...(customRoutesMap || {}) };

  // Get the default home label based on locale
  const defaultHomeLabel = locale === "ar" ? "الرئيسية" : "Home";
  const finalHomeLabel = homeLabel || defaultHomeLabel;

  // Skip locale segment from the pathname
  const pathWithoutLocale = pathname.replace(`/${locale}`, "");

  // Split the pathname into segments
  const pathSegments = pathWithoutLocale
    .split("/")
    .filter((segment) => segment !== "");

  // Transform label for better readability
  const transformLabel = (label: string) => {
    return label
      .replace(/-/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Check if a segment looks like an ID (UUID, ObjectId, etc)
  const isIdLikeSegment = (segment: string): boolean => {
    // Match UUID pattern
    const uuidPattern =
      /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

    // Match MongoDB ObjectId pattern (24 hex characters)
    const objectIdPattern = /^[0-9a-f]{24}$/i;

    // Match generic numeric ID
    const numericIdPattern = /^\d{4,}$/;

    return (
      uuidPattern.test(segment) ||
      objectIdPattern.test(segment) ||
      numericIdPattern.test(segment) ||
      // If segment contains mostly numbers and special characters, likely an ID
      (segment.length > 8 &&
        segment.replace(/[0-9\-_]/g, "").length < segment.length * 0.3)
    );
  };

  // Check if a segment should be disabled (super entity slug or in custom disabled list)
  const isSegmentDisabled = (segment: string): boolean => {
    const superEntityValues = Object.values(SUPER_ENTITY_SLUG);
    return (
      superEntityValues.includes(segment) ||
      isDisabledBreadcrumbSegment(segment)
    );
  };

  // Track whether the dynamic page title has already been used for an ID segment
  let pageTitleUsed = false;

  // Get label for ID segments from translation file or context
  const getIdSegmentLabel = (): string => {
    // Use the dynamic page title only for the first ID-like segment
    if (!pageTitleUsed && breadcrumbContext?.pageTitle) {
      pageTitleUsed = true;
      return breadcrumbContext.pageTitle;
    }
    pageTitleUsed = true;

    // Get the translation key for "details" from the breadcrumbs namespace
    // We need to get this from the default routes map since it should be translated there
    if (routesMap["details"]) {
      const details = routesMap["details"];
      return typeof details === "string" ? details : details.label;
    }

    // Fallback if translation key is missing
    return locale === "ar" ? "التفاصيل" : "Details";
  };

  // Get translated label for common segments
  const getCommonSegmentLabel = (segment: string): string | null => {
    const commonSegments: Record<string, { ar: string; en: string }> = {
      edit: { ar: "تعديل", en: "Edit" },
      add: { ar: "إضافة", en: "Add" },
      create: { ar: "إنشاء", en: "Create" },
      new: { ar: "جديد", en: "New" },
      view: { ar: "عرض", en: "View" },
      delete: { ar: "حذف", en: "Delete" },
      list: { ar: "قائمة", en: "List" },
    };

    const lowerSegment = segment.toLowerCase();
    if (commonSegments[lowerSegment]) {
      return commonSegments[lowerSegment][locale as "ar" | "en"];
    }

    return null;
  };

  // Search in routes map for custom label for specified route
  const getRouteInfo = (
    segment: string,
    fullPath: string,
    index: number
  ): { label: string; customHref?: string } => {
    // First look in the map for the full path
    if (routesMap[fullPath]) {
      const routeInfo = routesMap[fullPath];
      if (typeof routeInfo === "string") {
        return { label: routeInfo };
      } else {
        return { label: routeInfo.label, customHref: routeInfo.href };
      }
    }

    // Look in the map for the current segment name
    if (routesMap[segment]) {
      const routeInfo = routesMap[segment];
      if (typeof routeInfo === "string") {
        return { label: routeInfo };
      } else {
        return { label: routeInfo.label, customHref: routeInfo.href };
      }
    }

    // Check if this segment looks like an ID
    if (isIdLikeSegment(segment)) {
      // Use generic details label for any ID-like segment
      return { label: getIdSegmentLabel() };
    }

    // Check if this is a common segment that needs translation
    const commonLabel = getCommonSegmentLabel(segment);
    if (commonLabel) {
      return { label: commonLabel };
    }

    // If no custom label is found, use default
    return { label: transformLabel(segment) };
  };

  // Generate breadcrumb items
  const breadcrumbs = [
    {
      label: finalHomeLabel,
      href: `/user-profile`,
      isActive: pathSegments.length === 0,
      isDisabled: false, // Home is never disabled
    },
    ...pathSegments.map((segment, index) => {
      // Build the full path without locale
      const fullPathWithoutLocale = pathSegments.slice(0, index + 1).join("/");

      // Get custom route information from the map
      const { label, customHref } = getRouteInfo(
        segment,
        fullPathWithoutLocale,
        index
      );

      // Build default link if no custom link is provided (locale is added by i18n Link)
      const defaultHref = `/${pathSegments.slice(0, index + 1).join("/")}`;

      // Use custom link if provided
      const href = customHref || defaultHref;

      return {
        label, // Use custom label from getRouteInfo
        href,
        isActive: index === pathSegments.length - 1,
        isDisabled: isSegmentDisabled(segment), // Disable if it's a super entity slug or in disabled list
      };
    }),
  ];

  return (
    <nav aria-label="breadcrumbs" className={`breadcrumbs ${className}`}>
      <ol className="flex min-w-0 items-center gap-2 whitespace-nowrap">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1;
          return (
            <React.Fragment key={`${index}-${crumb.href}`}>
              {/* On small screens only the current page is shown */}
              <li
                className={
                  isLast ? "min-w-0 truncate" : "hidden shrink-0 sm:block"
                }
                title={isLast ? crumb.label : undefined}
              >
                {crumb.isActive ? (
                  <span className="font-medium text-primary">
                    {crumb.label}
                  </span>
                ) : crumb.isDisabled ? (
                  <span className="text-muted-foreground cursor-default">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    href={crumb.href}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {crumb.label}
                  </Link>
                )}
              </li>

              {/* Separator between items */}
              {!isLast && (
                <li className="hidden text-muted-foreground sm:block">
                  <span>/</span>
                </li>
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
