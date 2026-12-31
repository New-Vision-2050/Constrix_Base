"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteConversation, fetchConversations } from "./api";

type Props = {
  currentId: string | null;
  onOpen: (id: string) => Promise<void>;
  onDeleted: (id: string) => void;
};

export default function AssistantHistory({ currentId, onOpen, onDeleted }: Props) {
  const t = useTranslations("Assistant");
  const queryClient = useQueryClient();
  const [openFailed, setOpenFailed] = useState(false);
  const query = useQuery({
    queryKey: ["assistant", "conversations"],
    queryFn: fetchConversations,
  });
  const remove = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["assistant", "conversations"] });
      onDeleted(id);
    },
  });

  if (query.isLoading) {
    return (
      <div className="flex-1 space-y-2 p-4">
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className="h-11 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground">
        {t("loadFailed")}
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!query.data?.length) {
    return (
      <p className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
        {t("noHistory")}
      </p>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3">
      {(openFailed || remove.isError) && (
        <p role="alert" className="px-3 pb-2 text-sm text-destructive">
          {t("loadFailed")}
        </p>
      )}
      <ul className="space-y-1">
        {query.data.map((conversation) => (
          <li
            key={conversation.id}
            className={`flex items-center rounded-xl hover:bg-muted ${
              conversation.id === currentId ? "bg-muted" : ""
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setOpenFailed(false);
                onOpen(conversation.id).catch(() => setOpenFailed(true));
              }}
              className="min-h-11 min-w-0 flex-1 truncate rounded-xl px-3 text-start text-sm"
            >
              {conversation.title}
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(conversation.id)}
              aria-label={t("deleteChat", { title: conversation.title })}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
