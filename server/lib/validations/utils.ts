import { z } from "zod";
import { 
  ConversationSchema, 
  ChatUserSchema, 
  UserSchema, 
  MessageInputSchema,
  SearchQuerySchema,
  type Conversation,
  type ChatUser,
  type User,
  type MessageInput
} from "./chat";


export class ChatValidator {
  static MessageSchema: any;

  static validateMessage(data: { content: string, receiver_id: string }): MessageInput {
    return MessageInputSchema.parse(data);
  }

  static validateSocketMessage(data: Conversation): Conversation {
    return ConversationSchema.parse(data);
  }

  static validateUser(data: User): User {
    return UserSchema.parse(data);
  }

  static validateChatUser(data: ChatUser): ChatUser {
    return ChatUserSchema.parse(data);
  }

  static validateSearchQuery(query: string): string {
    const result = SearchQuerySchema.parse({ query });
    return result.query;
  }
}
