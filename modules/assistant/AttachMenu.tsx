"use client";

import { useRef } from "react";
import { FileText, FolderOpen, Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Props = {
  extensions: string[];
  disabled: boolean;
  onPick: (files: File[]) => void;
};

/** Files, or a folder with all of them. A browser can't offer both in one window. */
export default function AttachMenu({ extensions, disabled, onPick }: Props) {
  const t = useTranslations("Assistant");
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);

  function pick(input: HTMLInputElement) {
    onPick([...(input.files ?? [])]);
    // So that the same file can be picked again.
    input.value = "";
  }

  return (
    <>
      <input
        ref={files}
        type="file"
        multiple
        hidden
        accept={extensions.map((extension) => `.${extension}`).join(",")}
        onChange={(event) => pick(event.currentTarget)}
      />
      <input
        ref={folder}
        type="file"
        hidden
        // Every browser has it, but the types of React don't.
        {...{ webkitdirectory: "" }}
        onChange={(event) => pick(event.currentTarget)}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          type="button"
          disabled={disabled}
          aria-label={t("attach")}
          title={t("attach")}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <Paperclip className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top">
          <DropdownMenuItem className="min-h-10 gap-2" onSelect={() => files.current?.click()}>
            <FileText className="size-4" />
            {t("attachFiles")}
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-10 gap-2" onSelect={() => folder.current?.click()}>
            <FolderOpen className="size-4" />
            {t("attachFolder")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
