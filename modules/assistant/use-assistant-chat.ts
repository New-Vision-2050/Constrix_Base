import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchMessages,
  limitMessage,
  startTurn,
  streamTurn,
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
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      const controller = new AbortController();
      abort.current = controller;
      const answerId = crypto.randomUUID();
      setBusy(true);
      setTool(null);
      setProblem(null);
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "user", text },
      ]);

      try {
        const turn = await startTurn(text, conversationId);
        if (controller.signal.aborted) return;
        setConversationId(turn.conversation_id);

        let answer = "";
        let finished = false;
        for await (const event of streamTurn(turn.stream_token, controller.signal)) {
          if (event.type === "text") {
            answer += event.delta;
            const written = answer;
            setTool(null);
            setMessages((current) => [
              ...current.filter((message) => message.id !== answerId),
              { id: answerId, role: "assistant", text: written },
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

  const stop = useCallback(() => abort.current?.abort(), []);

  const reset = useCallback(() => {
    const running = abort.current;
    abort.current = null;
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

  return { conversationId, messages, busy, tool, problem, send, stop, reset, openConversation };
}
