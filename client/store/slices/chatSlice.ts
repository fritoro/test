import { StateCreator } from "zustand";
import type { User, ChatUser, Conversation } from "@/lib/validations";

export interface ChatSlice {
  chatUsers: ChatUser[];
  conversation: Conversation[];
  selectedUser: User | null;
  isBlocked: boolean;
  isBlockedByThem: boolean;
  isInChat: boolean;
  setIsInChat: (inChat: boolean) => void;
  setIsBlocked: (b: boolean) => void;
  setChatUsers: (users: ChatUser[]) => void;
  updateUser: (userId: string, updates) => void;
  setConversation: (conversation: Conversation[]) => void;
  addMessage: (msg: Conversation, currentUserId: string) => void;
  setSelectedUser: (u: User) => void;
  setIsBlockedByThem?: (b: boolean) => void;
}

export const createChatSlice: StateCreator<ChatSlice, [], [], ChatSlice> = (
  set,
  get
) => ({
  chatUsers: [],
  conversation: [],
  selectedUser: null,
  isBlocked: false,
  isBlockedByThem: false,
  isInChat: false,
  setIsInChat: (inChat) => set({ isInChat: inChat }),
  setIsBlockedByThem: (b) => set({ isBlockedByThem: b }),
  setIsBlocked: (b) => set({ isBlocked: b }),
  setChatUsers: (users) => set({ chatUsers: users }),
  updateUser: (userId, updates) =>
    set((state) => ({
      chatUsers: state.chatUsers.map((user) =>
        String(user.id) === String(userId) ? { ...user, ...updates } : user
      ),
    })),
  setConversation: (conversation) => set({ conversation }),
  addMessage: (message) => {
    set((s) => ({
      conversation: [
        ...s.conversation,
        {
          id: message.id,
          sender_id: message.sender_id,
          receiver_id: message.receiver_id,
          avatarurl: message.avatarurl,
          content: message.content,
          timestamp: message.timestamp,
          conversation_id: message.conversation_id,
        },
      ],
    }));
  },
  setSelectedUser: (user) => {
    set({ selectedUser: user });
    if (user) {
      // Store ONLY the user ID
      localStorage.setItem("selectedUserId", String(user.id));
    } else {
      // Clear when deselecting
      localStorage.removeItem("selectedUserId");
    }
  },
});
