import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchMessages,
  limitMessage,
  startTurn,
  streamTurn,
  type ActionCard,
  type ChatMessage,
} from "./api";

export type ChatProblem =
  | { kind: "failed" }
  | { kind: "stopped" }
  | { kind: "limit"; message: string };

/** One chat with the assistant: the messages, and the answer that is being written. */
export function useAssistantChat(onTurnEnd: () => void) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [tool, setTool] = useState<string | null>(null);
  const [problem, setProblem] = useState<ChatProblem | null>(null);
  const lastFiles = useRef<File[]>([]);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const send = useCallback(
    async (text: string, files: File[] = []) => {
      lastFiles.current = files;
      const controller = new AbortController();
      abort.current = controller;
      const answerId = crypto.randomUUID();
      setBusy(true);
      setTool(null);
      setProblem(null);
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "user", text, files: files.map((file) => file.name) },
      ]);

      try {
        const turn = await startTurn(text, conversationId, files);
        if (controller.signal.aborted) return;
        setConversationId(turn.conversation_id);

        let answer = "";
        let card: ActionCard | null = null;
        let finished = false;
        for await (const event of streamTurn(turn.stream_token, controller.signal)) {
          if (event.type === "text" || event.type === "card") {
            if (event.type === "text") answer += event.delta;
            else card = event.card;
            const written: ChatMessage = { id: answerId, role: "assistant", text: answer, card };
            setTool(null);
            setMessages((current) => [
              ...current.filter((message) => message.id !== answerId),
              written,
            ]);
          } else if (event.type === "tool") {
            setTool(event.name);
          } else {
            finished = event.type === "done";
          }
        }
        if (!finished) setProblem({ kind: "failed" });
      } catch (error) {
        // A chat that was closed or replaced has nothing to report.
        if (abort.current !== controller) return;
        const limit = limitMessage(error);
        setProblem(
          controller.signal.aborted
            ? { kind: "stopped" }
            : limit
              ? { kind: "limit", message: limit }
              : { kind: "failed" },
        );
      } finally {
        if (abort.current === controller) {
          abort.current = null;
          setBusy(false);
          setTool(null);
          onTurnEnd();
        }
      }
    },
    [conversationId, onTurnEnd],
  );

  const updateCard = useCallback((card: ActionCard) => {
    setMessages((current) =>
      current.map((message) => (message.card?.id === card.id ? { ...message, card } : message)),
    );
  }, []);

  /** The files are only here: an old chat keeps their names. */
  const retry = useCallback(() => {
    const question = messages.findLast((message) => message.role === "user");
    if (question) void send(question.text, lastFiles.current);
  }, [messages, send]);

  const stop = useCallback(() => abort.current?.abort(), []);

  const reset = useCallback(() => {
    const running = abort.current;
    abort.current = null;
    lastFiles.current = [];
    running?.abort();
    setConversationId(null);
    setMessages([]);
    setBusy(false);
    setTool(null);
    setProblem(null);
  }, []);

  const openConversation = useCallback(
    async (id: string) => {
      const loaded = await fetchMessages(id);
      reset();
      setConversationId(id);
      setMessages(loaded);
    },
    [reset],
  );

  return { conversationId, messages, busy, tool, problem, send, retry, updateCard, stop, reset, openConversation };
}
