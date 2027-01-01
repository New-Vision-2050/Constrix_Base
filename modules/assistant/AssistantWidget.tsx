"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { fetchStatus } from "./api";
import AssistantPanel from "./AssistantPanel";
import { useAssistantChat } from "./use-assistant-chat";

/**
 * The assistant, on every logged-in page. The button shows only where the backend says that this
 * user has it.
 */
export default function AssistantWidget() {
  const t = useTranslations("Assistant");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const status = useQuery({
    queryKey: ["assistant", "status"],
    queryFn: fetchStatus,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["assistant"] });
  }, [queryClient]);
  const chat = useAssistantChat(refresh);

  if (!status.data?.enabled) return null;

  if (open) {
    return (
      <AssistantPanel
        chat={chat}
        remainingToday={status.data.remaining_today}
        fileRules={status.data.files ?? null}
        onClose={() => setOpen(false)}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t("open")}
      title={t("title")}
      className="fixed bottom-24 end-5 z-40 flex size-12 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-lg hover:bg-muted sm:end-7"
    >
      <Sparkles className="size-5" />
    </button>
  );
}
