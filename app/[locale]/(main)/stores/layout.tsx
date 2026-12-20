import { PropsWithChildren } from "react";
import { ScopedIntlProvider } from "@/i18n/scoped-messages";

function StoresLayout({ children }: PropsWithChildren) {
  return (
    <ScopedIntlProvider scope="(main)/stores">
      <div className="px-8">{children}</div>
    </ScopedIntlProvider>
  );
}

export default StoresLayout;
