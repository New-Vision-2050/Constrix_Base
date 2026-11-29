"use client";

import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function PanelHeader({
  title,
  subtitle,
  icon,
  onBack,
}: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");

  return (
    <header className="flex items-center gap-3 border-b border-border px-3 py-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
        {icon}
      </span>
      <div className="min-w-0 flex-1 text-start">
        <h2 className="truncate text-base font-bold text-foreground">{title}</h2>
        {subtitle ? (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onBack}
        aria-label={t("chat.back")}
        className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
      >
        <ChevronLeft className="size-5 ltr:rotate-180" />
      </button>
    </header>
  );
}
