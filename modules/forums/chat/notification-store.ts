import { create } from "zustand";

export type ForumNotice = {
  id: string;
  kind: "message" | "announcement" | "forum";
  title: string;
  body: string;
  forumId?: string;
  groupId?: string;
  createdAt: number;
};

type ForumNoticeState = {
  items: ForumNotice[];
  unread: number;
  push: (item: Omit<ForumNotice, "id" | "createdAt">) => void;
  markAllRead: () => void;
};

export const useForumNotices = create<ForumNoticeState>((set) => ({
  items: [],
  unread: 0,
  push: (item) =>
    set((state) => ({
      unread: state.unread + 1,
      items: [
        {
          ...item,
          id: `${Date.now()}-${state.items.length}`,
          createdAt: Date.now(),
        },
        ...state.items,
      ].slice(0, 20),
    })),
  markAllRead: () => set({ unread: 0 }),
}));

let openGroupId: string | null = null;

export function setOpenForumGroup(groupId: string | null) {
  openGroupId = groupId;
}

export function isForumGroupOpen(groupId: string | undefined) {
  return Boolean(groupId) && openGroupId === groupId;
}
