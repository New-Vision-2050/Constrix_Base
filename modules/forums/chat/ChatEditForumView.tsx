"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { readValidationErrors } from "../api/client";
import { useUpdateForum } from "../hooks/use-forums";
import { forumKeys } from "../query-keys";
import PanelHeader from "./PanelHeader";

export default function ChatEditForumView({
  forumId,
  initialName,
  initialDescription,
  onBack,
}: {
  forumId: string;
  initialName: string;
  initialDescription: string;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const queryClient = useQueryClient();
  const update = useUpdateForum(forumId);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [nameError, setNameError] = useState("");

  function submit() {
    if (!name.trim()) {
      setNameError(t("common.requiredField"));
      return;
    }
    setNameError("");
    update.mutate(
      { name: name.trim(), description: description.trim() },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
          queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
          toast.success(t("chat.saved"));
          onBack();
        },
        onError: (error) => {
          const fields = readValidationErrors(error);
          if (fields?.name?.[0]) setNameError(fields.name[0]);
          else toast.error(t("common.saveFailed"));
        },
      },
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={t("chat.editForum")}
        icon={<Pencil className="size-5" />}
        onBack={onBack}
      />
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <label className="flex flex-col gap-1.5 text-start">
          <span className="text-sm font-semibold text-primary">{t("chat.forumName")}</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-11 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
          />
          {nameError && <span className="text-xs text-destructive">{nameError}</span>}
        </label>
        <label className="flex flex-col gap-1.5 text-start">
          <span className="text-sm font-semibold text-primary">
            {t("chat.forumDescription")}
          </span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            className="rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
      </div>
      <div className="border-t border-border p-3">
        <button
          type="button"
          disabled={update.isPending}
          onClick={submit}
          className="h-12 w-full rounded-2xl bg-primary text-sm font-semibold text-white disabled:opacity-60"
        >
          {t("chat.saveForum")}
        </button>
      </div>
    </div>
  );
}
