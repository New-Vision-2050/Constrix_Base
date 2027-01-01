import { _m, MessagesGroup } from "../../types";

export const roleTypesMessages = new MessagesGroup({
  all: _m("Grant all permissions", "منح جميع الصلاحيات"),
  permission: _m("Permission", "الصلاحية"),
  list: _m("List", "عرض القائمة"),
  view: _m("View", "عرض التفاصيل"),
  create: _m("Create", "إضافة"),
  update: _m("Update", "تعديل"),
  delete: _m("Delete", "حذف"),
  export: _m("Export", "تصدير"),
  import: _m("Import", "استيراد"),
  activate: _m("Activate", "تفعيل"),
  others: _m("Other permissions", "صلاحيات أخرى"),
  limit: _m("Limit", "العدد"),
  save: _m("Save permissions", "حفظ الصلاحيات"),
  saving: _m("Saving...", "جاري الحفظ..."),
  saved: _m("Permissions saved", "تم حفظ الصلاحيات"),
  saveFailed: _m("Could not save the permissions", "تعذر حفظ الصلاحيات"),
  loading: _m("Loading...", "جاري التحميل..."),
  loadFailed: _m("Could not load the permissions", "تعذر تحميل الصلاحيات"),
});
