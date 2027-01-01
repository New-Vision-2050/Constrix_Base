"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useTableStore } from "@/modules/table/store/useTableStore";
import { decideAction, type ActionCard } from "./api";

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
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm leading-6">
        {card.lines.map((line) => (
          <div key={line.label} className="contents">
            <dt className="text-muted-foreground">{line.label}</dt>
            <dd className="min-w-0 break-words">
              {line.before && (
                <del className="me-2 text-muted-foreground">
                  <bdi>{line.before}</bdi>
                </del>
              )}
              <bdi className={line.before ? "font-medium" : undefined}>{line.value}</bdi>
            </dd>
          </div>
        ))}
      </dl>

      {isPending ? (
        <>
          {card.warning && <p className="mt-3 text-sm leading-6 text-muted-foreground">{card.warning}</p>}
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

/** The change may be in a table behind the chat. */
function reloadTables() {
  const { tables, reloadTable, setLoading } = useTableStore.getState();
  const ids = Object.keys(tables);
  ids.forEach(reloadTable);
  setTimeout(() => ids.forEach((id) => setLoading(id, false)), 200);
}
