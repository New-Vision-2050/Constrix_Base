/** Actions that have a column of their own. Every other action is listed by name in the last column. */
export const allStaticPermissionTypes = ["list", "view", "create", "update", "delete", "export", "activate"];

export const isOtherPermissionType = (type: string) =>
  !allStaticPermissionTypes.includes(type);
