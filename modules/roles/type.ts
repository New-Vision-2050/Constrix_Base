export type PermissionItem = {
  id: string;
  key: string;
  type: string;
  /** The action in the user's language, such as "Approve" */
  type_name?: string;
  name: string;
  is_active: boolean;
};

export type PermissionsGroup = {
  [subEntity: string]: PermissionItem[];
};

export type PermissionsObject = {
  [entity: string]: PermissionsGroup;
};

export type RolePermissions = {
  id?: string;
  name?: string;
  permissions: PermissionsObject;
};

