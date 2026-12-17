"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { useLocale } from "next-intl";
import Header from "./header";
import { useEffect, useState } from "react";
import { useSidebarStore } from "@/store/useSidebarStore";
import { UserRoleType } from "@/app/[locale]/(main)/client-profile/[id]/types";
import { MobileDrawer } from "./mobile-drawer";
import AppFooter from "./app-footer";
import ForumChatWidget from "@/modules/forums/chat/ForumChatWidget";
import ForumNotificationListener from "@/modules/forums/chat/ForumNotificationListener";
import { ModernSidebar } from "./modern-sidebar";
import { useUiStyle } from "@/providers/ui-style-provider";

export default function MainLayout({
  children,
  mainLogo,
  name,
  serialNumber,
  userTypes,
}: Readonly<{
  children: React.ReactNode;
  isCentral: boolean;
  mainLogo?: string;
  name?: string;
  serialNumber?: string;
  userTypes: UserRoleType[];
}>) {
  const locale = useLocale();
  const isRtl = locale === "ar";
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const { uiStyle } = useUiStyle();
  const isModern = uiStyle === "modern";

  // handle side effects - clear side-menu when page reload
  useEffect(() => {
    if (typeof window !== "undefined" && "performance" in window) {
      const entry = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      const navType = entry?.type;

      if (navType === "reload") {
        useSidebarStore.getState().clearMenu();
      }
    }
  }, []);

  const handleMobileDrawerToggle = () => {
    setMobileDrawerOpen((prev) => !prev);
  };

  const handleMobileDrawerClose = () => {
    setMobileDrawerOpen(false);
  };

  return (
    <main className="relative" dir={isRtl ? "rtl" : "ltr"}>
      {/* Static backdrop: the animated stars were distracting and kept the CPU busy on every page. */}
      <div
        aria-hidden
        className="app-backdrop fixed inset-0 -z-20 transition-colors duration-500 ease-linear"
      />
      <MobileDrawer
        open={mobileDrawerOpen}
        onClose={handleMobileDrawerClose}
        userTypes={userTypes}
        name={name}
        serialNumber={serialNumber}
        mainLogo={mainLogo}
      />
      <SidebarProvider>
        {isModern ? (
          <>
            <ModernSidebar
              userTypes={userTypes}
              name={name}
              serialNumber={serialNumber}
              mainLogo={mainLogo}
            />
            <div className="relative flex min-h-svh min-w-0 flex-1 flex-col justify-between">
              <div className="min-w-0">
                <Header onMobileMenuClick={handleMobileDrawerToggle} />
                <div className="w-full px-4 md:px-6">{children}</div>
              </div>
              <AppFooter />
            </div>
          </>
        ) : (
          <>
            <AppSidebar
              userTypes={userTypes}
              name={name}
              serialNumber={serialNumber}
              mainLogo={mainLogo}
            />
            <SidebarInset className="bg-transparent md:overflow-hidden border-none min-h-svh relative flex flex-col justify-between">
              <div>
                <Header onMobileMenuClick={handleMobileDrawerToggle} />
                <div className="px-4 w-full">{children}</div>
              </div>
              <AppFooter />
            </SidebarInset>
          </>
        )}
      </SidebarProvider>
      <ForumNotificationListener />
      <ForumChatWidget />
    </main>
  );
}
