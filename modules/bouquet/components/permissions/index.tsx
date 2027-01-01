"use client";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { apiClient } from "@/config/axios-config";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import SubAccordionCategory from "./SubAccordionCategory";
import SubmitButton from "./SubmitButton";
import { PackagePermission, PermissionsTree } from "./types";

const itemsOf = (tree: PermissionsTree): PackagePermission[] =>
  Object.values(tree).flatMap((subPrograms) =>
    Object.values(subPrograms).flatMap((features) => Object.values(features).flat())
  );

export default function PermissionsBouquet({ packageId }: { packageId: string }) {
  const t = useTranslations("RoleTypes");
  const { can } = usePermissions();
  const [permissions, setPermissions] = useState<PermissionsTree | null>(null);
  const [active, setActive] = useState<Set<string>>(new Set());
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await apiClient.get(`/packages/${packageId}/permissions`);
      const tree: PermissionsTree = response.data.payload.permissions;
      const items = itemsOf(tree);
      setPermissions(tree);
      setActive(new Set(items.filter((item) => item.is_active).map((item) => item.id)));
      setLimits(Object.fromEntries(items.map((item) => [item.id, item.limit ?? 0])));
    } catch {
      // Showing an empty list instead would let a save take every permission away.
      setPermissions(null);
    } finally {
      setLoading(false);
    }
  }, [packageId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = useCallback((ids: string[], checked: boolean) => {
    setActive((previous) => {
      const next = new Set(previous);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  }, []);

  const changeLimit = useCallback((id: string, value: number) => {
    setLimits((previous) => ({ ...previous, [id]: value }));
  }, []);

  const submit = async () => {
    if (!permissions) return;
    setSubmitting(true);
    try {
      await apiClient.post(`/packages/${packageId}/assign-permissions`, {
        permissions: [...active],
        limits: itemsOf(permissions)
          .filter((item) => item.type === "create" && limits[item.id] > 0)
          .map((item) => ({ permission_id: item.id, number: limits[item.id] })),
      });
      toast.success(t("saved"));
      await load();
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64 animate-pulse text-lg">
        {t("loading")}
      </div>
    );
  }

  if (!permissions) {
    return (
      <div className="flex justify-center items-center h-64 text-lg text-red-500">
        {t("loadFailed")}
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      <Accordion type="multiple" className="w-full">
        {Object.entries(permissions).map(([program, subPrograms]) => (
          <AccordionItem key={program} value={program} className="border rounded-lg">
            <AccordionTrigger className="px-4 py-3 text-lg font-semibold rounded-t-lg">
              {program}
            </AccordionTrigger>
            <AccordionContent className="px-4 py-3">
              <Accordion type="multiple" className="w-full space-y-2">
                {Object.entries(subPrograms).map(([subProgram, features]) => (
                  <SubAccordionCategory
                    key={subProgram}
                    value={`${program}-${subProgram}`}
                    name={subProgram}
                    features={features}
                    active={active}
                    limits={limits}
                    onToggle={toggle}
                    onLimitChange={changeLimit}
                  />
                ))}
              </Accordion>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {can(PERMISSIONS.package.update) && (
        <SubmitButton onSubmit={submit} submitting={submitting} />
      )}
    </div>
  );
}
