import { isDevelopment } from "@/utils/is-development";
import type { Permission } from "./types/permission";

type CheckForType = string | ((permissions: Permission[]) => boolean);

export type CanCheckArguments = (CheckForType | CheckForType[])[];

const CHANGES = [
  "UPDATE",
  "UPDATE_STATUS",
  "DELETE",
  "ACTIVATE",
  "EXPORT",
  "APPROVE",
  "REJECT",
  "ARCHIVE",
  "RESTORE",
  "ASSIGN",
  "SHARE",
  "CANCEL",
  "DOWNLOAD",
  "REGENERATE",
];

/**
 * Whoever may change a thing may see it: where a screen asks for LIST or VIEW, the other actions on the same feature
 * are enough too. CREATE is not one of them. The backend follows the same rule in
 * `modules/RoleAndPermission/Access/SeesWhatItChanges.php`; change both together.
 */
export const enoughFor = (key: string): string[] => {
  const [, feature, action] = key.match(/^(.+)_(LIST|VIEW)$/) ?? [];
  if (!action) return [key];
  const others = action === "LIST" ? ["VIEW", ...CHANGES] : CHANGES;
  return [key, ...others.map((other) => `${feature}_${other}`)];
};

/**
 * Creates a permission checking function that supports AND/OR logic.
 *
 * @param permissions - Array of user permissions
 * @returns A function that checks if user has required permissions
 *
 * @example
 * ```typescript
 * const userPermissions = [{ key: "read" }, { key: "write" }, { key: "admin" }];
 * const can = createCan(userPermissions);
 *
 * // Check single permission
 * can("read") // true
 * can("delete") // false
 *
 * // AND logic: user needs ALL permissions
 * can("read", "write") // true (has both)
 * can("read", "delete") // false (missing delete)
 *
 * // OR logic: user needs ANY permission from array
 * can(["admin", "moderator"]) // true (has admin)
 * can(["delete", "ban"]) // false (has neither)
 *
 * // Combined AND + OR logic
 * can("read", ["admin", "moderator"]) // true (has read AND admin)
 * can("delete", ["admin", "moderator"]) // false (missing delete)
 *
 * // Custom function checks
 * can((perms) => perms.length > 2) // true (has 3 permissions)
 * can("read", (perms) => perms.some(p => p.key.startsWith("admin"))) // true
 * ```
 */
export const createCan =
  (permissions: Permission[] | "bypass") =>
  (...checkFor: CanCheckArguments): boolean => {
    function checkForItem(check: CheckForType): boolean {
      // bypass all permissions if dev bypass is enabled
      if (
        permissions === "bypass" ||
        (isDevelopment &&
          process.env.NEXT_PUBLIC_DEV_BYPASS_ANY_PERMISSION === "true")
      )
        return true;
      
      // Handle case where permissions is undefined or null
      if (!permissions || !Array.isArray(permissions)) {
        return false;
      }
      
      switch (typeof check) {
        case "string": {
          const enough = enoughFor(check);
          return permissions.some((p) => enough.includes(p.key));
        }
        case "function":
          return check(permissions);
        default:
          throw new Error(
            `Unsupported type for permission check: ${typeof check}`
          );
      }
    }
    return checkFor.every((check) => {
      if (Array.isArray(check)) {
        return check.some(checkForItem);
      } else {
        return checkForItem(check);
      }
    });
  };

/**
 * The two checkers every screen uses, in the browser and on the server.
 *
 * - `can`: a super admin inside the central company passes every check.
 *   Everyone else needs the permission itself.
 * - `strictCan`: the real permission list for everyone, super admins included.
 */
export const createPermissionCheckers = ({
  permissions,
  isSuperAdmin = false,
  isCentralCompany = false,
}: {
  permissions?: Permission[] | null;
  isSuperAdmin?: boolean;
  isCentralCompany?: boolean;
}) => ({
  can: createCan(
    isSuperAdmin && isCentralCompany ? "bypass" : permissions || []
  ),
  strictCan: createCan(permissions || []),
});
