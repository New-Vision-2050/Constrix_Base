"use client";
import { useTranslations } from "next-intl";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { allStaticPermissionTypes } from "@/modules/roles/constant";
import PermissionRow from "./PermissionRow";
import { FeaturePermissions } from "./types";

interface SubAccordionCategoryProps {
  value: string;
  name: string;
  features: FeaturePermissions;
  active: Set<string>;
  limits: Record<string, number>;
  onToggle: (ids: string[], checked: boolean) => void;
  onLimitChange: (id: string, value: number) => void;
}

export default function SubAccordionCategory({
  value,
  name,
  features,
  ...row
}: SubAccordionCategoryProps) {
  const t = useTranslations("RoleTypes");
  const ids = Object.values(features).flatMap((items) => items.map((item) => item.id));

  return (
    <AccordionItem value={value} className="border rounded-lg">
      <AccordionTrigger className="px-4 py-2 text-base font-medium rounded-t-lg">
        {name}
      </AccordionTrigger>
      <AccordionContent className="px-4 py-3">
        <div className="overflow-x-auto">
          <table className="min-w-full bg-transparent">
            <thead>
              <tr className="text-sm font-medium">
                <th className="px-4 py-3 text-center">
                  <Checkbox
                    aria-label={t("all")}
                    checked={ids.every((id) => row.active.has(id))}
                    onCheckedChange={(checked) => row.onToggle(ids, checked === true)}
                  />
                </th>
                <th className="px-4 py-3 text-start">{t("permission")}</th>
                {allStaticPermissionTypes.map((type) => (
                  <th key={type} className="px-4 py-3 text-center whitespace-nowrap">
                    {t(type)}
                  </th>
                ))}
                <th className="px-4 py-3 text-start whitespace-nowrap">{t("others")}</th>
                <th className="px-4 py-3 text-center">{t("limit")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(features).map(([feature, items]) => (
                <PermissionRow key={feature} feature={feature} items={items} {...row} />
              ))}
            </tbody>
          </table>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
