import { _m, MessagesGroup } from "../../types";

export const headerMessages = new MessagesGroup({
  MainSystemManagement: _m("Main System Management", "ادارة النظام الرئيسي"),
  Logout: _m("Logout", "تسجيل الخروج"),
  branches: _m("Branches", "الفروع"),
  profile: _m("My account", "حسابي"),
  changeMail: _m("Change email", "تغيير البريد الالكتروني"),
  changePassword: _m("Change password", "تغيير كلمة المرور"),
  appearance: _m("Appearance", "المظهر"),
  colors: _m("Colors", "الألوان"),
  colorDefault: _m("Default", "الافتراضي"),
  colorGreen: _m("Green", "الأخضر"),
  layoutStyle: _m("Layout", "شكل الواجهة"),
  layoutClassic: _m("Classic", "الكلاسيكي"),
  layoutModern: _m("New design", "التصميم الجديد"),
  footerMessage: _m(
    "Powered by New Vision Technology",
    "مشغل بواسطة شركة نيو فيجن التقنية",
  ),
});
