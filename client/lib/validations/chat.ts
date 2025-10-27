import { z } from "zod";

export const UserSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatarurl: z.string(),
  status: z.string().optional(),
  last_seen: z.string().optional(),
  conversation_id: z.string().optional(),
  unread_count: z.string().optional(),
  last_message_content: z.string().optional(),
  last_message_sender_id: z.string().optional(),
  is_blocked_by_me: z.boolean().optional(),
  online_friends: z.number().optional(),
});

export const ChatUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  avatarurl: z.string(),
  status: z.string(),
  last_seen: z.string(),
  conversation_id: z.string(),
  unread_count: z.string(),
  last_message_content: z.string(),
  last_message_sender_id: z.string(),
  is_blocked_by_me: z.boolean(),
});

export const ConversationSchema = z.object({
  id: z.string(),
  sender_id: z.string(),
  receiver_id: z.string(),
  content: z.string(),
  timestamp: z.string(),
  avatarurl: z.string(),
  conversation_id: z.string(),
});

export const MessageInputSchema = z.object({
  content: z
    .string()
    .min(1, "Please enter a message before sending")
    .max(1000, "Your message is too long. Please keep it under 1000 characters")
    .trim(),
  receiver_id: z.string(),
});

export interface ChatAreaProps {
  setStartedSince: (date: string | null) => void;
  typedUserId: string;
}

export const SearchQuerySchema = z.object({
  query: z
    .string()
    .max(50, "Search query is too long (maximum 50 characters)")
    .trim(),
});

export const PaginationSchema = z.object({
  limit: z.number().min(1).max(100).default(10),
  offset: z.number().min(0).default(0),
});

export const BlockUserSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  block: z.boolean(),
});

export const SocketMessageSchema = z.object({
  id: z.string(),
  sender_id: z.string(),
  receiver_id: z.string(),
  content: z.string(),
  timestamp: z.string(),
  avatarurl: z.string(),
  conversation_id: z.string(),
});

export const TypingEventSchema = z.object({
  userId: z.string(),
  isTyping: z.boolean(),
});

export interface emitDataSendMessage {
  newMessage: Conversation;
  senderUser: User;
}

export type User = z.infer<typeof UserSchema>;
export type ChatUser = z.infer<typeof ChatUserSchema>;
export type Conversation = z.infer<typeof ConversationSchema>;
export type MessageInput = z.infer<typeof MessageInputSchema>;

export type SearchQuery = z.infer<typeof SearchQuerySchema>;
export type Pagination = z.infer<typeof PaginationSchema>;
export type BlockUser = z.infer<typeof BlockUserSchema>;
export type SocketMessage = z.infer<typeof SocketMessageSchema>;
export type TypingEvent = z.infer<typeof TypingEventSchema>;
