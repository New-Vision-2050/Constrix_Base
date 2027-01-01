export interface PackagePermission {
  id: string;
  key: string;
  type: string;
  /** The action in the user's language, such as "Approve" */
  type_name?: string;
  name: string;
  is_active?: boolean;
  limit?: number;
}

/** feature => permissions */
export type FeaturePermissions = Record<string, PackagePermission[]>;

/** program => sub program => feature => permissions */
export type PermissionsTree = Record<string, Record<string, FeaturePermissions>>;
