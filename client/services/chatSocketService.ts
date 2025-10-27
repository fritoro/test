import { Socket } from "socket.io-client";
import { ChatValidator } from "@/lib/validations";
import type { User, ChatUser, Conversation } from "@/lib/validations/chat";
import type { emitDataSendMessage } from "@/lib/validations";
import i18n from "@/conf/i18n";
import { toast } from "react-hot-toast";
import { queryClient } from "@/App";

interface SocketEventHandlerParams {
  socket: Socket;
  loggedUser: User;
  selectedUser: User | null;
  chatUsers: ChatUser[];
  isInChat?: boolean;
  addMessage: (message: Conversation, userId: string) => void;
  setIsBlockedByThem?: (b: boolean) => void;
  setIsBlocked?: (b: boolean) => void;
}

export class ChatSocketService {
  private static instance: ChatSocketService;
  private handlers: Map<string, (...args: any[]) => void> = new Map();

  static getInstance(): ChatSocketService {
    if (!ChatSocketService.instance) {
      ChatSocketService.instance = new ChatSocketService();
    }
    return ChatSocketService.instance;
  }

  setupSocketListeners(params: SocketEventHandlerParams) {
    const {
      socket,
      loggedUser,
      selectedUser,
      chatUsers,
      addMessage,
      isInChat,
      setIsBlockedByThem,
      setIsBlocked,
    } = params;

    this.cleanup();

    this.registerHandler(
      "user_blocked",
      (data: { userId: string; blockedId: string; blockerUser: User }) => {
        if (data.blockedId === loggedUser?.id) {
          toast.error(
            i18n.t("toasts.blockedBy") + ` ${data.blockerUser.username}`,
            {
              style: {
                background: "#1f2937",
                color: "#f9fafb",
                border: "1px solid #ef4444",
                fontWeight: "600",
              },
              iconTheme: {
                primary: "#ef4444",
                secondary: "#1f2937",
              },
              duration: 3000,
            }
          );
          setIsBlockedByThem(true);
          setIsBlocked(true);
        }
        if (loggedUser?.id === data.userId) {
          toast.success(i18n.t("toasts.blockSuccess"), {
            style: {
              background: "#1f2937",
              color: "#f9fafb",
              border: "1px solid #10b981",
              fontWeight: "600",
            },
            iconTheme: {
              primary: "#10b981",
              secondary: "#1f2937",
            },
            duration: 3000,
          });
        }
      }
    );

    this.registerHandler("refresh_chat_users", () => {
      queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    });

    this.registerHandler(
      "user_unblocked",
      (data: { userId: string; unblockedId: string; blockerUser: User }) => {
        if (data.unblockedId === loggedUser?.id) {
          toast.success(
            i18n.t("toasts.unblockedBy") + ` ${data.blockerUser.username}`,
            {
              style: {
                background: "#1f2937",
                color: "#f9fafb",
                border: "1px solid #10b981",
                fontWeight: "600",
              },
              iconTheme: {
                primary: "#10b981",
                secondary: "#1f2937",
              },
              duration: 3000,
            }
          );
          setIsBlockedByThem(false);
          setIsBlocked(false);
        }
        if (loggedUser?.id === data.userId) {
          toast.success(i18n.t("toasts.unblockSuccess"), {
            style: {
              background: "#1f2937",
              color: "#f9fafb",
              border: "1px solid #10b981",
              fontWeight: "600",
            },
            iconTheme: {
              primary: "#10b981",
              secondary: "#1f2937",
            },
            duration: 3000,
          });
        }
      }
    );

    this.registerHandler("receive_message", (senderData) => {
      this.handleReceiveMessage(senderData, {
        loggedUser,
        selectedUser,
        chatUsers,
        addMessage,
        socket,
        isInChat,
      });
    });

    this.handlers.forEach((handler, event) => {
      socket.on(event, handler);
    });
  }

  private handleReceiveMessage(
    senderData: emitDataSendMessage,
    context: {
      loggedUser: User | null;
      selectedUser: User | null;
      chatUsers: ChatUser[];
      isInChat?: boolean;
      addMessage: (message: Conversation, userId: string) => void;
      socket: Socket;
    }
  ) {
    const {
      loggedUser,
      selectedUser,
      chatUsers,
      addMessage,
      socket,
      isInChat,
    } = context;

    if (!senderData?.newMessage) {
      console.error("Invalid message data: missing newMessage");
      return;
    }

    const messageValidation = ChatValidator.validateSocketMessage(
      senderData.newMessage
    );

    const validatedMessage = messageValidation;

    try {
      if (validatedMessage.receiver_id === loggedUser?.id) {
        queryClient.invalidateQueries({ queryKey: ["chatUsers"] });

        // Only show toast if user is not in chat page
        console.log("Message received - isInChat:", isInChat);
        if (!isInChat) {
          toast.success(
            i18n.t("chat.newMessageFrom") +
              ` ${senderData.senderUser.username}`,
            {
              style: {
                background: "#1f2937",
                color: "#f9fafb",
                border: "1px solid #10b981",
                fontWeight: "600",
              },
              iconTheme: {
                primary: "#10b981",
                secondary: "#1f2937",
              },
              duration: 3000,
            }
          );
        }
      }

      if (
        this.isMessageRelevantToCurrentChat(
          validatedMessage,
          loggedUser,
          selectedUser
        )
      ) {
        addMessage(validatedMessage, loggedUser?.id || "");

        if (
          !chatUsers.find(
            (u) => String(u.id) === String(validatedMessage.sender_id)
          )
        ) {
          socket.emit("refresh_chat_users", validatedMessage.receiver_id);
        }
      }
    } catch (error) {
      console.error("Error processing message:", error);
    }
  }

  private isMessageRelevantToCurrentChat(
    message: any,
    loggedUser: User | null,
    selectedUser: User | null
  ): boolean {
    if (!loggedUser || !selectedUser) return false;

    return (
      (String(message.sender_id) === String(loggedUser.id) &&
        String(message.receiver_id) === String(selectedUser.id)) ||
      (String(message.receiver_id) === String(loggedUser.id) &&
        String(message.sender_id) === String(selectedUser.id))
    );
  }

  private registerHandler(event: string, handler: (...args: any[]) => void) {
    this.handlers.set(event, handler);
  }

  cleanup() {
    this.handlers.clear();
  }

  removeListeners(socket: Socket) {
    this.handlers.forEach((_, event) => {
      socket.off(event);
    });
  }
}

export const eventListners = (params: SocketEventHandlerParams) => {
  const service = ChatSocketService.getInstance();
  service.setupSocketListeners(params);
  return service;
};

export const cleanupChatSocketListeners = (socket: Socket) => {
  const service = ChatSocketService.getInstance();
  service.removeListeners(socket);
};
