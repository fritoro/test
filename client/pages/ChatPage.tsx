import { ChatArea } from "../components/chat/ChatArea";
import { ChatLeftSidebar } from "../components/chat/ChatLeftSidebar";
import { ChatRightSidebar } from "../components/chat/ChatRightSidebar";
import { RootStore, useStore } from "../store/useStore.ts";
import { useEffect, useMemo, useState } from "react";
import { ChatMenu } from "../components/chat/ChatMenu";
import { MessageSquare } from "lucide-react";
import api from "@/utils/Axios";
import { queryClient } from "@/App";
import { useChatUsers } from "@/store/useChatUsers.ts";
import { useTranslation } from "react-i18next";

export const ChatPage = () => {
  const { t } = useTranslation();
  const socket = useStore((state: RootStore) => state.socket);
  const user = useStore((state: RootStore) => state.user);
  const isBlocked = useStore((state: RootStore) => state.isBlocked);
  const setIsBlocked = useStore((state: RootStore) => state.setIsBlocked);
  const setChatUsers = useStore((state: RootStore) => state.setChatUsers);
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const setSelectedUser = useStore((state: RootStore) => state.setSelectedUser);
  const [startedSince, setStartedSince] = useState<string | null>(null);
  const [typedUserId, setTypedUserId] = useState<string | null>(null);
  const socketState = useStore((state: RootStore) => state.socketState);
  const setIsInChat = useStore((state: RootStore) => state.setIsInChat);
  const {
    data,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
  } = useChatUsers();

  const allChatUsers = data?.pages.flat() ?? [];

  useEffect(() => {
    setChatUsers(allChatUsers);
  }, [data, setChatUsers]);

  useEffect(() => {
    // Wait for chat users to load
    if (allChatUsers.length === 0) return;

    // Get saved user ID (not full object)
    const savedUserId = localStorage.getItem("selectedUserId");

    if (savedUserId) {
      // Find user from fresh chat users data
      const user = allChatUsers.find((u) => String(u.id) === savedUserId);

      if (user) {
        // User found - use fresh data from server
        setSelectedUser(user);
      } else {
        // User not found (deleted, blocked, or not in chat list)
        localStorage.removeItem("selectedUserId");
      }
    }

    setIsInChat(true);

    return () => {
      setIsInChat(false);
    };
  }, [allChatUsers, setSelectedUser, setIsInChat]);

  useEffect(() => {
    if (!socket || socketState !== "joined") return;

    socket.on("typing", (sid) => {
      setTypedUserId(sid);
    });

    socket.on("stop_typing", () => {
      setTypedUserId(null);
    });

    return () => {
      socket.off("typing");
      socket.off("stop_typing");
    };
  }, [socket, socketState]);

  useEffect(() => {
    if (!selectedUser || !user) {
      setIsBlocked(false);
      setTypedUserId(null);
      return;
    }
    setTypedUserId(null);

    const checkBlockedStatus = async () => {
      try {
        const res = await api.get(`/chat/users/block/${selectedUser?.id}`);
        setIsBlocked(!res.data.canInteract);
      } catch (error) {
        console.error("Error fetching block status:", error);
      }
    };
    checkBlockedStatus();
    queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
  }, [selectedUser]);

  useEffect(() => {
    if (!socket) return;

    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
      queryClient.invalidateQueries({ queryKey: ["friends"] });
    };

    socket.on("refresh_chat_users", handler);

    return () => {
      socket.off("refresh_chat_users", handler);
    };
  }, [socket]);

  return (
    <div className="flex items-center h-full">
      <div className="flex h-[900px] justify-center w-full">
        <div className="flex w-3/4 gap-4 justify-center">
          <ChatLeftSidebar
            chatUsersData={{
              hasNextPage,
              fetchNextPage,
              isFetchingNextPage,
              isLoading,
              isError,
              error,
            }}
            typedUserId={typedUserId}
          />
          <div className="flex-1 bg-gray_3/80 rounded-[27px] flex flex-col w-[695px] h-[829px]">
            {selectedUser ? (
              <>
                <ChatMenu />
                <ChatArea
                  setStartedSince={setStartedSince}
                  typedUserId={typedUserId}
                />
              </>
            ) : (
              <div className="flex flex-col gap-4 items-center justify-center h-full">
                <MessageSquare className="text-white/50 size-16" />
                <p className="text-white/50">{t("chat.noUserSelected")}</p>
              </div>
            )}
          </div>
          <ChatRightSidebar startedSince={startedSince} />
          <div></div>
        </div>
      </div>
    </div>
  );
};
