import { useCallback, useEffect, useRef, useState } from "react";
import { useStore, RootStore } from "../../store/useStore.ts";
import { MessageSquareLock } from "lucide-react";
import { Input } from "./Input";
import api from "@/utils/Axios";
import { queryClient } from "@/App";
import { useMessages } from "@/store/useMessages.ts";
import { type ChatAreaProps } from "@/lib/validations";
import { useTranslation } from "react-i18next";

export const ChatArea = ({ setStartedSince, typedUserId }: ChatAreaProps) => {
  const { t } = useTranslation();
  const socket = useStore((state: RootStore) => state.socket);
  const user = useStore((state: RootStore) => state.user);
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const conversation = useStore((state: RootStore) => state.conversation);
  const isBlocked = useStore((state: RootStore) => state.isBlocked);
  const setIsBlocked = useStore((state: RootStore) => state.setIsBlocked);
  const setIsBlockedByThem = useStore(
    (state: RootStore) => state.setIsBlockedByThem
  );
  const isBlockedByThem = useStore((state: RootStore) => state.isBlockedByThem);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const {
    data,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
  } = useMessages(selectedUser ? String(selectedUser.id) : null);

  const typingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    typingRef.current?.scrollIntoView({ behavior: "instant" });
  }, [typedUserId]);

  const filteredConversation = conversation?.filter(
    (msg) =>
      (String(msg.receiver_id) === String(selectedUser?.id) &&
        String(msg.sender_id) === String(user?.id)) ||
      (String(msg.sender_id) === String(selectedUser?.id) &&
        String(msg.receiver_id) === String(user?.id))
  );

  const allMessages = [
    ...(data?.pages.flat() ?? []),
    ...(filteredConversation || []),
  ];
  const uniqueMessages = allMessages.filter(
    (msg, index, self) => index === self.findIndex((m) => m.id === msg.id)
  );

  uniqueMessages.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  useEffect(() => {
    if (!selectedUser) return;
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
    }, 300);
  }, [selectedUser, conversation]);

  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
  }, [isBlocked]);

  useEffect(() => {
    if (!socket || !user) {
      console.log("Socket or user not available");
      return;
    }

    const checkBlockedStatus = async () => {
      try {
        const res = await api.get(`/chat/users/block/${selectedUser?.id}`);
        setIsBlocked(!res.data.canInteract);
        setIsBlockedByThem(res.data.blockedBy);
      } catch (error) {
        console.error("Error fetching block status:", error);
      }
    };
    checkBlockedStatus();
    queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
    queryClient.invalidateQueries({ queryKey: ["messages"] });
  }, [socket, user, selectedUser]);

  useEffect(() => {
    if (!selectedUser || isLoading) return;

    const addLastRead = async () => {
      const lastMessage = uniqueMessages[uniqueMessages.length - 1];

      if (!lastMessage) return;

      if (lastMessage.sender_id !== user?.id) {
        console.log("Updating last read for message ID:", lastMessage.id);
        try {
          await api.post(
            `/chat/messages/unreadCount/${lastMessage.conversation_id}/${selectedUser?.id}`
          );
          queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
        } catch (error) {
          console.error("Error updating last read:", error);
        }
      }
    };
    addLastRead();
  }, [selectedUser, uniqueMessages.length, isLoading]);

  const formatConversationStartedDate = (timestamp: string) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
  };

  const conversationStartedDate =
    uniqueMessages.length > 0 ? uniqueMessages[0].timestamp : null;

  useEffect(() => {
    setStartedSince(conversationStartedDate);
  }, [conversationStartedDate]);

  const getGroupedMessages = useCallback(() => {
    const grouped: { [key: string]: typeof uniqueMessages } = {};
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    uniqueMessages.forEach((message) => {
      const messageDate = new Date(message.timestamp);
      let dateKey: string;

      if (
        messageDate.getDate() === today.getDate() &&
        messageDate.getMonth() === today.getMonth() &&
        messageDate.getFullYear() === today.getFullYear()
      ) {
        dateKey = t("chat.today");
      } else if (
        messageDate.getDate() === yesterday.getDate() &&
        messageDate.getMonth() === yesterday.getMonth() &&
        messageDate.getFullYear() === yesterday.getFullYear()
      ) {
        dateKey = t("chat.yesterday");
      } else {
        const month = messageDate.toLocaleDateString("en-US", {
          month: "short",
        });
        dateKey =
          t(`chat.monthsShort.${month}`) +
          ` ${messageDate.getDate()}, ${messageDate.getFullYear()}`;
      }

      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(message);
    });
    return grouped;
  }, [uniqueMessages, t]);

  const groupedMessages = getGroupedMessages();

  return (
    <>
      {isError ? (
        <div className="flex items-center justify-center h-full">
          <p className="text-red-500">
            {String((error as any)?.message || t("chat.error"))}
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full size-10 border-4 border-white/70 border-t-transparent"></div>
        </div>
      ) : (
        <>
          <div
            ref={chatContainerRef}
            className={`${
              isBlocked && "opacity-60"
            } flex-1 overflow-y-auto px-4 custom-scrollbar`}
          >
            {hasNextPage ? (
              <div className="p-2 flex items-center justify-center">
                <button
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="animate-spin rounded-full size-6 border-4 border-white/70 border-t-transparent"></div>
                    </div>
                  ) : (
                    <span className="block text-[16px] text-white/70 hover:text-white">
                      {t("chat.more")}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8">
                <img
                  src={
                    selectedUser.avatarurl?.startsWith("http")
                      ? selectedUser.avatarurl
                      : `${import.meta.env.VITE_API_URL?.replace("/api", "")}${
                          selectedUser.avatarurl
                        }`
                  }
                  alt={selectedUser.username}
                  className="rounded-full size-[90px] mb-4"
                />
                <h2 className="text-[20px] w-[400px] truncate text-center font-semibold text-white mb-2">
                  {selectedUser.username}
                </h2>
                <p className="text-white/70 text-sm">
                  {formatConversationStartedDate(conversationStartedDate)}
                </p>
              </div>
            )}

            {Object.entries(groupedMessages).map(([date, messages]) => (
              <div key={date}>
                <div className="flex items-center justify-center my-4">
                  <div className="bg-white/80 rounded-full px-2 text-center">
                    <span className="text-gray_2/80 text-[12px]">{date}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-4">
                  {messages?.map((conv, index) => {
                    const messageTime = new Date(
                      conv.timestamp
                    ).toLocaleTimeString("en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    });
                    const isFromCurrentUser =
                      String(conv.sender_id) === String(user?.id);

                    const nextMessage = messages[index + 1];

                    const TIME_THRESHOLD = 5 * 60 * 1000;

                    const isLastInGroup =
                      !nextMessage ||
                      String(nextMessage.sender_id) !==
                        String(conv.sender_id) ||
                      new Date(nextMessage.timestamp).getTime() -
                        new Date(conv.timestamp).getTime() >
                        TIME_THRESHOLD;

                    const shouldShowAvatar =
                      !isFromCurrentUser && isLastInGroup;

                    return (
                      <div
                        key={index}
                        className={`flex items-center gap-4 ${
                          isFromCurrentUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isFromCurrentUser && (
                          <div className="flex-shrink-0">
                            {shouldShowAvatar ? (
                              <img
                                src={
                                  conv.avatarurl?.startsWith("http")
                                    ? conv.avatarurl
                                    : `${import.meta.env.VITE_API_URL?.replace(
                                        "/api",
                                        ""
                                      )}${conv.avatarurl}`
                                }
                                className="rounded-full size-[50px]"
                              />
                            ) : (
                              <div className="size-[50px]" />
                            )}
                          </div>
                        )}
                        <div
                          className={`relative flex flex-col gap-1  max-w-[400px] rounded-[15px] p-3 ${
                            isFromCurrentUser
                              ? "bg-sender_text"
                              : "bg-receiver_text"
                          }`}
                        >
                          <span className="block text-[14px]  break-all">
                            {conv.content}
                          </span>
                          <div className="flex justify-end gap-1 items-center">
                            <span className="text-[10px] w-[40px] h-[13px] text-end">
                              {messageTime}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {typedUserId === selectedUser?.id && (
              <div
                ref={typingRef}
                className="flex space-x-1 ml-[66px] mt-[16px]"
              >
                <span className="size-2 bg-white/50 rounded-full animate-bounce" />
                <span
                  className="size-2 bg-white/50 rounded-full animate-bounce"
                  style={{ animationDelay: "0.12s" }}
                />
                <span
                  className="size-2 bg-white/50 rounded-full animate-bounce"
                  style={{ animationDelay: "0.24s" }}
                />
              </div>
            )}
            <div />
            {isBlocked && !isBlockedByThem ? (
              <div className="flex-1 p-4">
                <div className="flex flex-col items-center justify-end h-full text-white/50 text-sm">
                  <MessageSquareLock size={30} />
                  <p className="mt-2">
                    {t("chat.youBlocked")} {selectedUser.username}
                  </p>
                </div>
              </div>
            ) : (
              isBlockedByThem && (
                <div className="flex-1 p-4">
                  <div className="flex flex-col items-center justify-end h-full text-white/50 text-sm">
                    <MessageSquareLock size={30} />
                    <p className="mt-2">
                      {t("chat.youAreBlockedBy")} {selectedUser.username}
                    </p>
                  </div>
                </div>
              )
            )}
            <div ref={messagesEndRef}></div>
          </div>
          <div className="relative flex items-center justify-center p-3">
            <Input disabled={isBlocked || isBlockedByThem} />
          </div>
        </>
      )}
    </>
  );
};
