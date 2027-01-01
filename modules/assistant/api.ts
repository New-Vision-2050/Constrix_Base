import { isAxiosError } from "axios";
import { apiClient, baseURL } from "@/config/axios-config";

export type CardLine = { label: string; value: string; before?: string };

/** A change that waits for the user, or what became of it. */
export type ActionCard = {
  id: string;
  status: "pending" | "running" | "done" | "cancelled" | "failed" | "expired";
  title: string;
  lines: CardLine[];
  /** One for each record, when one card changes many. The notes say what stays as it is, and why. */
  groups?: { title: string; lines: CardLine[]; notes: string[] }[];
  warning: string | null;
  message: string | null;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** Names of the files that went with it. In an old chat they are part of the text. */
  files?: string[];
  card?: ActionCard | null;
};

export type Conversation = { id: string; title: string; updated_at: string | null };

export type FileRules = { max: number; max_kilobytes: number; extensions: string[] };

export type AssistantStatus = {
  enabled: boolean;
  remaining_today: number;
  /** Null where files can't be sent. */
  files?: FileRules | null;
};

type StartedTurn = { conversation_id: string; turn_id: string; stream_token: string };

type StreamEvent =
  | { type: "text"; delta: string }
  | { type: "tool"; name: string }
  | { type: "card"; card: ActionCard }
  | { type: "done" }
  | { type: "error" };

export async function fetchStatus(): Promise<AssistantStatus> {
  const response = await apiClient.get("/assistant/status");
  return response.data.payload;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const response = await apiClient.get("/assistant/conversations");
  return response.data.payload ?? [];
}

export async function fetchMessages(id: string): Promise<ChatMessage[]> {
  const response = await apiClient.get(`/assistant/conversations/${id}`);
  return response.data.payload.messages;
}

export async function deleteConversation(id: string): Promise<void> {
  await apiClient.delete(`/assistant/conversations/${id}`);
}

export async function decideAction(id: string, decision: "confirm" | "cancel"): Promise<ActionCard> {
  const response = await apiClient.post(`/assistant/actions/${id}/${decision}`);
  return response.data.payload;
}

export async function startTurn(
  text: string,
  conversationId: string | null,
  files: File[],
): Promise<StartedTurn> {
  const question = { text, conversation_id: conversationId };
  const response =
    files.length === 0
      ? await apiClient.post("/assistant/messages", question)
      : await apiClient.postForm("/assistant/messages", withFiles(question, files));
  return response.data.payload;
}

function withFiles(question: { text: string; conversation_id: string | null }, files: File[]): FormData {
  const form = new FormData();
  form.set("text", question.text);
  if (question.conversation_id) form.set("conversation_id", question.conversation_id);
  for (const file of files) form.append("files[]", file, file.name);
  return form;
}

/** The backend's own sentence, such as the daily limit. Null when it is not meant for people. */
export function limitMessage(error: unknown): string | null {
  if (!isAxiosError(error)) return null;
  const status = error.response?.status;
  const message: unknown = error.response?.data?.message;
  return (status === 409 || status === 429) && typeof message === "string"
    ? message
    : null;
}

/** Reads the answer while it is being written. The token opens this one answer only. */
export async function* streamTurn(
  token: string,
  signal: AbortSignal,
): AsyncGenerator<StreamEvent> {
  const response = await fetch(`${new URL(baseURL).origin}/assistant-stream`, {
    method: "POST",
    headers: { "X-Assistant-Turn": token },
    signal,
  });
  if (!response.ok || !response.body) {
    throw new Error(`assistant stream answered ${response.status}`);
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.startsWith("data: ")) yield JSON.parse(line.slice(6));
    }
  }
}
