"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, CircleAlert, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/modules/table/store/useTableStore";
import { decideAction, type ActionCard, type CardLine } from "./api";

type Props = {
  card: ActionCard;
  onChange: (card: ActionCard) => void;
};

/** A change the assistant prepared. The server wrote it, and nothing happens before "confirm". */
export default function AssistantCard({ card, onChange }: Props) {
  const t = useTranslations("Assistant");
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (decision: "confirm" | "cancel") => decideAction(card.id, decision),
    onSuccess: (decided) => {
      onChange(decided);
      if (decided.status === "done") {
        void queryClient.invalidateQueries();
        reloadTables();
      }
    },
  });
  const isPending = card.status === "pending";

  return (
    <section aria-label={card.title} className="rounded-2xl border border-border p-4">
      <h3 className="text-sm font-semibold">{card.title}</h3>
      <Lines lines={card.lines} />
      {card.groups && card.groups.length > 0 && (
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {card.groups.map((group, at) => (
            <li key={at}>
              <details open={at === 0} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-sm leading-6 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 break-words font-medium">{group.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{t("newValues", { count: group.lines.length })}</span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
                </summary>
                <div className="pb-3">
                  {group.lines.length > 0 && <Lines lines={group.lines} />}
                  {group.notes.length > 0 && (
                    <ul className="mt-3 list-disc space-y-1 ps-5 text-sm leading-6 text-muted-foreground">
                      {group.notes.map((note) => (
                        <li key={note} className="break-words">{note}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {isPending ? (
        <>
          {card.warning && <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">{card.warning}</p>}
          {decide.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {t("decisionFailed")}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <Button
              className="h-10 flex-1 rounded-xl"
              loading={decide.isPending && decide.variables === "confirm"}
              disabled={decide.isPending}
              onClick={() => decide.mutate("confirm")}
            >
              {t("confirm")}
            </Button>
            <Button
              variant="outline"
              className="h-10 rounded-xl"
              disabled={decide.isPending}
              onClick={() => decide.mutate("cancel")}
            >
              {t("cancel")}
            </Button>
          </div>
        </>
      ) : (
        <p
          role="status"
          className={`mt-4 flex items-start gap-2 text-sm leading-6 ${
            card.status === "done" ? "text-success" : card.status === "failed" ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {card.status === "done" && <CircleCheck className="mt-1 size-4 shrink-0" />}
          {card.status === "failed" && <CircleAlert className="mt-1 size-4 shrink-0" />}
          {card.message ?? t(`card_${card.status}`)}
        </p>
      )}
    </section>
  );
}

function Lines({ lines }: { lines: CardLine[] }) {
  return (
    <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm leading-6">
      {lines.map((line, at) => (
        <div key={at} className="contents">
          <dt className="text-muted-foreground">{line.label}</dt>
          <dd className="min-w-0 break-words">
            {line.before && line.before !== "-" && (
              <del className="me-2 text-muted-foreground">
                <bdi>{line.before}</bdi>
              </del>
            )}
            <bdi className={line.before ? "font-medium" : undefined}>{line.value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The change may be in a table behind the chat. */
function reloadTables() {
  const { tables, reloadTable, setLoading } = useTableStore.getState();
  const ids = Object.keys(tables);
  ids.forEach(reloadTable);
  setTimeout(() => ids.forEach((id) => setLoading(id, false)), 200);
}
