import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/modules/table/components/ui/switch";
import { allStaticPermissionTypes, isOtherPermissionType } from "@/modules/roles/constant";
import { PackagePermission } from "./types";

interface PermissionRowProps {
  feature: string;
  items: PackagePermission[];
  active: Set<string>;
  limits: Record<string, number>;
  onToggle: (ids: string[], checked: boolean) => void;
  onLimitChange: (id: string, value: number) => void;
}

export default function PermissionRow({
  feature,
  items,
  active,
  limits,
  onToggle,
  onLimitChange,
}: PermissionRowProps) {
  const ids = items.map((item) => item.id);
  const create = items.find((item) => item.type === "create");

  return (
    <tr>
      <td className="px-4 py-4 text-center">
        <Checkbox
          aria-label={feature}
          checked={ids.every((id) => active.has(id))}
          onCheckedChange={(checked) => onToggle(ids, checked === true)}
        />
      </td>
      <td className="px-4 py-4 text-start text-sm font-medium">{feature}</td>
      {allStaticPermissionTypes.map((type) => {
        const item = items.find((candidate) => candidate.type === type);
        return (
          <td key={type} className="px-4 py-4 text-center">
            <Switch
              aria-label={item?.name}
              checked={!!item && active.has(item.id)}
              disabled={!item}
              onCheckedChange={(checked) => item && onToggle([item.id], checked)}
            />
          </td>
        );
      })}
      <td className="px-4 py-4">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {items
            .filter((item) => isOtherPermissionType(item.type))
            .map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <Checkbox
                  id={item.id}
                  checked={active.has(item.id)}
                  onCheckedChange={(checked) => onToggle([item.id], checked === true)}
                />
                <Label htmlFor={item.id} className="whitespace-nowrap">
                  {item.type_name ?? item.name}
                </Label>
              </div>
            ))}
        </div>
      </td>
      <td className="px-4 py-4 text-center">
        <Input
          type="number"
          min="0"
          aria-label={create?.name}
          className="w-16 p-1 text-center bg-sidebar border rounded"
          value={(create && limits[create.id]) || ""}
          disabled={!create || !active.has(create.id)}
          onChange={(event) =>
            create && onLimitChange(create.id, Math.max(0, parseInt(event.target.value) || 0))
          }
        />
      </td>
    </tr>
  );
}
